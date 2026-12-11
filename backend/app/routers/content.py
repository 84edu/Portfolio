"""Router for Tool 2: Multi-Stage Content Workflow (POST /api/content/generate)."""

from fastapi import APIRouter, Depends, Request

from app.config import Settings, get_settings
from app.llm_client import GeminiClient
from app.schemas.content import ContentGenerateRequest, ContentGenerateResponse
from app.security import verify_inference_access
from app.services.content_service import generate_content_workflow

router = APIRouter(
    prefix="/api/content",
    tags=["content"],
    dependencies=[Depends(verify_inference_access)],
)


def get_llm_client(request: Request) -> GeminiClient:
    """Provide a GeminiClient backed by the shared lifespan HTTP client when available."""
    shared_http = getattr(request.app.state, "http_client", None)
    return GeminiClient(http_client=shared_http)


@router.post("/generate", response_model=ContentGenerateResponse)
async def generate_content(
    payload: ContentGenerateRequest,
    settings: Settings = Depends(get_settings),
    llm_client: GeminiClient = Depends(get_llm_client),
) -> ContentGenerateResponse:
    """Generate a structured outline, draft, SEO metadata, GEO answer blocks, and validation report."""
    return await generate_content_workflow(
        payload=payload,
        settings=settings,
        llm_client=llm_client,
    )
