"""Router for Tool 4: Absurd Decision & Excuse Generator (POST /api/excuses/generate)."""

from fastapi import APIRouter, Depends, Request

from app.config import Settings, get_settings
from app.llm_client import GeminiClient
from app.schemas.excuses import ExcusesGenerateRequest, ExcusesGenerateResponse
from app.security import verify_inference_access
from app.services.excuses_service import generate_excuse_or_decision

router = APIRouter(
    prefix="/api/excuses",
    tags=["excuses"],
    dependencies=[Depends(verify_inference_access)],
)


def get_llm_client(request: Request) -> GeminiClient:
    """Provide a GeminiClient backed by the shared lifespan HTTP client when available."""
    shared_http = getattr(request.app.state, "http_client", None)
    return GeminiClient(http_client=shared_http)


@router.post("/generate", response_model=ExcusesGenerateResponse)
async def generate_excuse(
    payload: ExcusesGenerateRequest,
    settings: Settings = Depends(get_settings),
    llm_client: GeminiClient = Depends(get_llm_client),
) -> ExcusesGenerateResponse:
    """Generate a rule-steered witty excuse or everyday decision with fallback strategy."""
    return await generate_excuse_or_decision(
        payload=payload,
        settings=settings,
        llm_client=llm_client,
    )
