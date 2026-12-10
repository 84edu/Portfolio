"""FastAPI entrypoint for the stateless AI Portfolio Hub backend."""

from collections.abc import AsyncIterator
from contextlib import asynccontextmanager
import httpx
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.config import get_settings
from app.routers import content, costs, excuses, hr, story
from app.security import CLIENT_HEADER_NAME, register_exception_handlers


@asynccontextmanager
async def lifespan(app: FastAPI) -> AsyncIterator[None]:
    """Manage a lightweight shared HTTP client pool for outbound Gemini calls."""
    limits = httpx.Limits(max_connections=20, max_keepalive_connections=5)
    async with httpx.AsyncClient(limits=limits) as client:
        app.state.http_client = client
        yield


def create_app() -> FastAPI:
    """Create and configure the FastAPI application instance."""
    settings = get_settings()

    app = FastAPI(
        title="AI Portfolio Hub API",
        version="0.1.0",
        docs_url="/api/docs" if settings.enable_docs else None,
        redoc_url=None,
        openapi_url="/api/openapi.json" if settings.enable_docs else None,
        lifespan=lifespan,
    )

    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.allowed_origins_list,
        allow_credentials=False,
        allow_methods=["GET", "POST", "OPTIONS"],
        allow_headers=["Content-Type", CLIENT_HEADER_NAME],
        max_age=3600,
    )

    register_exception_handlers(app)

    @app.get("/api/health", tags=["system"])
    async def health_check() -> dict[str, str]:
        """Lightweight liveness probe for Google Cloud Run and local checks."""
        return {"status": "ok"}

    app.include_router(hr.router)
    app.include_router(content.router)
    app.include_router(costs.router)
    app.include_router(excuses.router)
    app.include_router(story.router)

    return app


app = create_app()
