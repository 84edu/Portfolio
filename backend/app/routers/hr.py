"""Router for Tool 1: HR Job Posting & Requirements Analyzer (POST /api/hr/check)."""

from fastapi import APIRouter, Depends, Request

from app.config import Settings, get_settings
from app.llm_client import GeminiClient
from app.schemas.hr import HRCheckRequest, HRCheckResponse
from app.security import verify_inference_access
from app.services.hr_service import analyze_job_posting

router = APIRouter(
    prefix="/api/hr",
    tags=["hr"],
    dependencies=[Depends(verify_inference_access)],
)


def get_llm_client(request: Request) -> GeminiClient:
    """Provide a GeminiClient backed by the shared lifespan HTTP client when available."""
    shared_http = getattr(request.app.state, "http_client", None)
    return GeminiClient(http_client=shared_http)


@router.post("/check", response_model=HRCheckResponse)
async def check_job_posting(
    payload: HRCheckRequest,
    settings: Settings = Depends(get_settings),
    llm_client: GeminiClient = Depends(get_llm_client),
) -> HRCheckResponse:
    """Audit a job posting for buzzwords, ambiguity, and bias risks."""
    return await analyze_job_posting(
        payload=payload,
        settings=settings,
        llm_client=llm_client,
    )
