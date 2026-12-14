"""Router for Tool 3: Household & Subscription Cost Mirror (POST /api/costs/analyze)."""

from fastapi import APIRouter, Depends, Request

from app.config import Settings, get_settings
from app.llm_client import GeminiClient
from app.schemas.costs import CostsAnalyzeRequest, CostsAnalyzeResponse
from app.security import verify_inference_access
from app.services.costs_service import analyze_household_costs

router = APIRouter(
    prefix="/api/costs",
    tags=["costs"],
    dependencies=[Depends(verify_inference_access)],
)


def get_llm_client(request: Request) -> GeminiClient:
    """Provide a GeminiClient backed by the shared lifespan HTTP client when available."""
    shared_http = getattr(request.app.state, "http_client", None)
    return GeminiClient(http_client=shared_http)


@router.post("/analyze", response_model=CostsAnalyzeResponse)
async def analyze_costs(
    payload: CostsAnalyzeRequest,
    settings: Settings = Depends(get_settings),
    llm_client: GeminiClient = Depends(get_llm_client),
) -> CostsAnalyzeResponse:
    """Categorize fixed expenses, calculate exact monthly/yearly totals, and highlight savings."""
    return await analyze_household_costs(
        payload=payload,
        settings=settings,
        llm_client=llm_client,
    )
