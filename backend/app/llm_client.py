"""Stateless async Google Gemini REST client with strict timeout, token, and schema bounds."""

import json
import logging
from typing import TypeVar
import httpx
from pydantic import BaseModel, ValidationError

from app.config import Settings
from app.security import AppError

logger = logging.getLogger("portfolio.llm")

T = TypeVar("T", bound=BaseModel)

GEMINI_API_BASE_URL = "https://generativelanguage.googleapis.com/v1beta/models"


def _strip_markdown_fences(raw_text: str) -> str:
    """Strip optional ```json ... ``` wrappers if returned by a model."""
    cleaned = raw_text.strip()
    if cleaned.startswith("```"):
        lines = cleaned.splitlines()
        if lines:
            lines = lines[1:]
        if lines and lines[-1].strip().startswith("```"):
            lines = lines[:-1]
        cleaned = "\n".join(lines).strip()
    return cleaned


class GeminiClient:
    """Lightweight Gemini REST client enforcing timeout, output token cap, and Pydantic output validation."""

    def __init__(self, http_client: httpx.AsyncClient | None = None) -> None:
        self._external_client = http_client

    async def generate_structured(
        self,
        *,
        settings: Settings,
        system_instruction: str,
        user_prompt: str,
        response_model: type[T],
        temperature: float = 0.25,
        max_output_tokens: int | None = None,
    ) -> T:
        """Call Gemini API and validate the JSON response against response_model."""
        api_key = settings.gemini_api_key.strip()
        if not api_key or api_key == "your_gemini_api_key_here":
            raise AppError(
                status_code=503,
                code="LLM_NOT_CONFIGURED",
                user_message=(
                    "Der Live-KI-Service ist aktuell nicht konfiguriert (fehlender API-Key). "
                    "Du kannst aber jederzeit den Button „Beispiel laden“ nutzen, um das Tool sofort zu testen."
                ),
            )

        model_id = settings.gemini_model.strip()
        if not model_id:
            raise AppError(
                status_code=503,
                code="MODEL_NOT_CONFIGURED",
                user_message="Kein gültiges Sprachmodell in der Server-Konfiguration hinterlegt.",
            )

        effective_max_tokens = min(
            max_output_tokens or settings.llm_max_output_tokens,
            settings.llm_max_output_tokens,
        )

        url = f"{GEMINI_API_BASE_URL}/{model_id}:generateContent"
        payload = {
            "systemInstruction": {
                "parts": [{"text": system_instruction}],
            },
            "contents": [
                {
                    "role": "user",
                    "parts": [{"text": user_prompt}],
                }
            ],
            "generationConfig": {
                "temperature": temperature,
                "maxOutputTokens": effective_max_tokens,
                "responseMimeType": "application/json",
                "responseJsonSchema": response_model.model_json_schema(),
            },
        }
        headers = {
            "x-goog-api-key": api_key,
            "Content-Type": "application/json",
        }
        timeout = httpx.Timeout(settings.llm_timeout_seconds)

        try:
            if self._external_client is not None:
                response = await self._external_client.post(
                    url, json=payload, headers=headers, timeout=timeout
                )
            else:
                async with httpx.AsyncClient(timeout=timeout) as client:
                    response = await client.post(url, json=payload, headers=headers)
        except httpx.TimeoutException as exc:
            raise AppError(
                status_code=504,
                code="LLM_TIMEOUT",
                user_message=(
                    "Die KI-Analyse hat das Zeitlimit überschritten. "
                    "Bitte versuche es mit einem etwas kürzeren Text erneut."
                ),
            ) from exc
        except httpx.HTTPError as exc:
            logger.warning("Upstream LLM transport error: %s", type(exc).__name__)
            raise AppError(
                status_code=502,
                code="LLM_UPSTREAM_UNREACHABLE",
                user_message="Der KI-Dienst ist momentan nicht erreichbar. Bitte versuche es gleich noch einmal.",
            ) from exc

        if response.status_code == 429:
            raise AppError(
                status_code=429,
                code="LLM_QUOTA_REACHED",
                user_message=(
                    "Das API-Kontingent des KI-Modells ist kurzzeitig ausgeschöpft. "
                    "Bitte warte einen kurzen Moment oder nutze die Beispiel-Vorschau."
                ),
            )

        if response.status_code >= 400:
            logger.warning("Upstream LLM returned HTTP %d", response.status_code)
            raise AppError(
                status_code=502,
                code="LLM_UPSTREAM_ERROR",
                user_message="Die KI-Anfrage konnte vom Modell-Anbieter nicht verarbeitet werden.",
            )

        try:
            body = response.json()
        except ValueError as exc:
            raise AppError(
                status_code=502,
                code="LLM_INVALID_JSON_ENVELOPE",
                user_message="Ungültige Antwortstruktur vom KI-Dienst erhalten.",
            ) from exc

        candidates = body.get("candidates") or []
        if not candidates:
            raise AppError(
                status_code=422,
                code="LLM_BLOCKED_OR_EMPTY",
                user_message=(
                    "Für diese Eingabe konnte keine Analyse generiert werden "
                    "(Sicherheitsfilter oder leere Modellantwort)."
                ),
            )

        first_candidate = candidates[0]
        finish_reason = first_candidate.get("finishReason", "")
        parts = (first_candidate.get("content") or {}).get("parts") or []
        raw_text = "".join(part.get("text", "") for part in parts if isinstance(part, dict))

        if not raw_text.strip():
            raise AppError(
                status_code=502,
                code="LLM_EMPTY_CONTENT",
                user_message="Das Sprachmodell hat keine auswertbare Antwort zurückgegeben.",
            )

        cleaned_json = _strip_markdown_fences(raw_text)
        try:
            parsed = json.loads(cleaned_json)
            if isinstance(parsed, list) and len(parsed) == 1 and isinstance(parsed[0], dict):
                parsed = parsed[0]
            return response_model.model_validate(parsed)
        except (ValueError, ValidationError) as exc:
            logger.warning(
                "Structured output validation failed (finish_reason=%s, error=%s)",
                finish_reason,
                type(exc).__name__,
            )
            if finish_reason == "MAX_TOKENS":
                raise AppError(
                    status_code=422,
                    code="LLM_OUTPUT_TRUNCATED",
                    user_message=(
                        "Die Analyse war zu umfangreich und wurde am Token-Limit abgeschnitten. "
                        "Bitte versuche es mit einem etwas kompakteren Ausschnitt."
                    ),
                ) from exc
            raise AppError(
                status_code=502,
                code="LLM_SCHEMA_MISMATCH",
                user_message=(
                    "Die KI-Antwort entsprach nicht dem erwarteten Strukturschema. "
                    "Bitte starte die Prüfung noch einmal."
                ),
            ) from exc
