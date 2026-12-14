"""Security guardrails: direct-access protection, IP rate limiting, input bounds, and safe errors."""

import hashlib
import logging
import secrets
import threading
import time
from collections import deque
from fastapi import Depends, FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from starlette.exceptions import HTTPException as StarletteHTTPException

from app.config import Settings, get_settings

logger = logging.getLogger("portfolio.security")

CLIENT_HEADER_NAME = "X-Portfolio-Client"
CLIENT_HEADER_EXPECTED = "portfolio-hub"


class AppError(Exception):
    """Sanitized application exception safe for external HTTP responses."""

    def __init__(
        self,
        status_code: int,
        code: str,
        user_message: str,
        headers: dict[str, str] | None = None,
    ) -> None:
        super().__init__(code)
        self.status_code = status_code
        self.code = code
        self.user_message = user_message
        self.headers = headers or {}


class SlidingWindowRateLimiter:
    """Memory-bounded, privacy-preserving IP sliding-window rate limiter."""

    def __init__(self, window_seconds: float = 60.0, max_buckets: int = 4096) -> None:
        self._window_seconds = window_seconds
        self._max_buckets = max_buckets
        self._salt = secrets.token_bytes(16)
        self._buckets: dict[str, deque[float]] = {}
        self._lock = threading.Lock()
        self._last_cleanup = time.monotonic()

    def _hash_ip(self, raw_ip: str) -> str:
        """Hash IP with ephemeral in-memory salt so raw IPs are never stored."""
        digest = hashlib.sha256(self._salt + raw_ip.encode("utf-8", errors="ignore"))
        return digest.hexdigest()[:24]

    def _cleanup_expired(self, now: float) -> None:
        """Evict expired timestamps and cap total tracked buckets to protect RAM."""
        cutoff = now - self._window_seconds
        expired_keys = [
            key
            for key, timestamps in self._buckets.items()
            if not timestamps or timestamps[-1] <= cutoff
        ]
        for key in expired_keys:
            del self._buckets[key]

        if len(self._buckets) >= self._max_buckets:
            # Drop oldest bucket if memory cap is reached under flood conditions
            oldest_key = next(iter(self._buckets))
            del self._buckets[oldest_key]

        self._last_cleanup = now

    def check_and_record(self, raw_ip: str, limit_per_minute: int) -> tuple[bool, int]:
        """Return (allowed, retry_after_seconds) for the hashed client IP."""
        now = time.monotonic()
        cutoff = now - self._window_seconds
        key = self._hash_ip(raw_ip)

        with self._lock:
            if now - self._last_cleanup > 30.0 or len(self._buckets) >= self._max_buckets:
                self._cleanup_expired(now)

            bucket = self._buckets.get(key)
            if bucket is None:
                bucket = deque()
                self._buckets[key] = bucket

            while bucket and bucket[0] <= cutoff:
                bucket.popleft()

            if len(bucket) >= limit_per_minute:
                retry_after = max(1, int(self._window_seconds - (now - bucket[0])) + 1)
                return False, retry_after

            bucket.append(now)
            return True, 0


rate_limiter = SlidingWindowRateLimiter()


def extract_client_ip(request: Request) -> str:
    """Extract non-spoofable client IP behind Google Cloud Run proxy or local dev."""
    forwarded_for = request.headers.get("x-forwarded-for")
    if forwarded_for:
        # Cloud Run appends the verified connecting client IP as the last entry
        parts = [part.strip() for part in forwarded_for.split(",") if part.strip()]
        if parts:
            return parts[-1]
    if request.client and request.client.host:
        return request.client.host
    return "unknown"


def verify_inference_access(
    request: Request,
    settings: Settings = Depends(get_settings),
) -> None:
    """Block direct endpoint access and enforce per-IP rate limiting on inference routes."""
    if settings.enforce_direct_access_guard:
        origin = (request.headers.get("origin") or "").strip().rstrip("/")
        client_marker = (request.headers.get(CLIENT_HEADER_NAME) or "").strip()

        if origin not in settings.allowed_origins_list or client_marker != CLIENT_HEADER_EXPECTED:
            raise AppError(
                status_code=403,
                code="DIRECT_ACCESS_FORBIDDEN",
                user_message=(
                    "Direkter API-Zugriff ist deaktiviert. Bitte nutze die Anwendungen direkt über "
                    "tools.mohandeszadeh.com."
                ),
            )

    client_ip = extract_client_ip(request)
    allowed, retry_after = rate_limiter.check_and_record(
        client_ip, settings.rate_limit_per_minute
    )
    if not allowed:
        raise AppError(
            status_code=429,
            code="RATE_LIMIT_EXCEEDED",
            user_message=(
                f"Du hast das Limit von {settings.rate_limit_per_minute} Anfragen pro Minute erreicht. "
                f"Bitte warte ca. {retry_after} Sekunden und versuche es erneut."
            ),
            headers={"Retry-After": str(retry_after)},
        )


def enforce_max_input_chars(text: str, settings: Settings, label: str = "Text") -> None:
    """Enforce configured MAX_INPUT_CHARS upper bound on incoming user text."""
    if len(text) > settings.max_input_chars:
        raise AppError(
            status_code=422,
            code="INPUT_TOO_LONG",
            user_message=(
                f"{label} überschreitet das zulässige Maximum von {settings.max_input_chars} Zeichen "
                f"(aktuell: {len(text)} Zeichen). Bitte kürze den Text etwas."
            ),
        )


def register_exception_handlers(app: FastAPI) -> None:
    """Attach sanitized global exception handlers that never leak internals or user prompts."""

    @app.exception_handler(AppError)
    async def handle_app_error(_request: Request, exc: AppError) -> JSONResponse:
        return JSONResponse(
            status_code=exc.status_code,
            content={"error": {"code": exc.code, "message": exc.user_message}},
            headers=exc.headers,
        )

    @app.exception_handler(RequestValidationError)
    async def handle_validation_error(
        _request: Request, exc: RequestValidationError
    ) -> JSONResponse:
        # Summarize field names only; never reflect raw user inputs or internal schema traces
        fields: list[str] = []
        for err in exc.errors():
            loc = [str(part) for part in err.get("loc", ()) if part != "body"]
            if loc:
                fields.append(".".join(loc))
        field_hint = f" ({', '.join(dict.fromkeys(fields))})" if fields else ""
        return JSONResponse(
            status_code=422,
            content={
                "error": {
                    "code": "INVALID_INPUT",
                    "message": (
                        f"Deine Eingabe konnte nicht validiert werden{field_hint}. "
                        "Bitte prüfe Länge und Pflichtfelder."
                    ),
                }
            },
        )

    @app.exception_handler(StarletteHTTPException)
    async def handle_http_exception(
        _request: Request, exc: StarletteHTTPException
    ) -> JSONResponse:
        messages = {
            404: "Der angeforderte Endpunkt existiert nicht.",
            405: "Diese HTTP-Methode ist für diesen Endpunkt nicht erlaubt.",
        }
        message = messages.get(
            exc.status_code,
            "Die Anfrage konnte nicht verarbeitet werden.",
        )
        return JSONResponse(
            status_code=exc.status_code,
            content={"error": {"code": f"HTTP_{exc.status_code}", "message": message}},
        )

    @app.exception_handler(Exception)
    async def handle_unexpected_error(_request: Request, exc: Exception) -> JSONResponse:
        # Log exception type only; never log payloads, prompts, or secrets
        logger.error("Unhandled server exception: %s", type(exc).__name__)
        return JSONResponse(
            status_code=500,
            content={
                "error": {
                    "code": "INTERNAL_ERROR",
                    "message": (
                        "Es ist ein unerwarteter Serverfehler aufgetreten. "
                        "Bitte versuche es in einem Moment erneut."
                    ),
                }
            },
        )
