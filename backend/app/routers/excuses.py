"""Stub router for Tool 4: Absurd Decision & Excuse Generator (POST /api/excuses/generate)."""

from fastapi import APIRouter, Depends

from app.schemas.stubs import ExcusesGenerateStubRequest
from app.security import AppError, verify_inference_access

router = APIRouter(
    prefix="/api/excuses",
    tags=["excuses"],
    dependencies=[Depends(verify_inference_access)],
)


@router.post("/generate")
async def generate_excuse(_payload: ExcusesGenerateStubRequest) -> dict[str, str]:
    """Placeholder endpoint reserved for Vertical Slice 4."""
    raise AppError(
        status_code=501,
        code="TOOL_NOT_IMPLEMENTED",
        user_message="Der Entscheidungs- & Ausreden-Generator folgt im nächsten Ausbauschritt.",
    )
