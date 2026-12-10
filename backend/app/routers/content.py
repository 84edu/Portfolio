"""Stub router for Tool 2: Structured Content Workflow (POST /api/content/generate)."""

from fastapi import APIRouter, Depends

from app.schemas.stubs import ContentGenerateStubRequest
from app.security import AppError, verify_inference_access

router = APIRouter(
    prefix="/api/content",
    tags=["content"],
    dependencies=[Depends(verify_inference_access)],
)


@router.post("/generate")
async def generate_content(_payload: ContentGenerateStubRequest) -> dict[str, str]:
    """Placeholder endpoint reserved for Vertical Slice 2."""
    raise AppError(
        status_code=501,
        code="TOOL_NOT_IMPLEMENTED",
        user_message="Der Content-Workflow folgt im nächsten Ausbauschritt (Vertical Slice 2).",
    )
