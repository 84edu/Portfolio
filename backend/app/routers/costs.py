"""Stub router for Tool 3: Household & Subscription Cost Mirror (POST /api/costs/analyze)."""

from fastapi import APIRouter, Depends

from app.schemas.stubs import CostsAnalyzeStubRequest
from app.security import AppError, verify_inference_access

router = APIRouter(
    prefix="/api/costs",
    tags=["costs"],
    dependencies=[Depends(verify_inference_access)],
)


@router.post("/analyze")
async def analyze_costs(_payload: CostsAnalyzeStubRequest) -> dict[str, str]:
    """Placeholder endpoint reserved for Vertical Slice 3."""
    raise AppError(
        status_code=501,
        code="TOOL_NOT_IMPLEMENTED",
        user_message="Der Haushalts- & Abo-Kosten-Spiegel folgt im nächsten Ausbauschritt.",
    )
