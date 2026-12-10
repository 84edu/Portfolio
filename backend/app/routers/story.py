"""Stub router for Tool 5: Mini-Story / Mystery Game (POST /api/story/turn)."""

from fastapi import APIRouter, Depends

from app.schemas.stubs import StoryTurnStubRequest
from app.security import AppError, verify_inference_access

router = APIRouter(
    prefix="/api/story",
    tags=["story"],
    dependencies=[Depends(verify_inference_access)],
)


@router.post("/turn")
async def play_story_turn(_payload: StoryTurnStubRequest) -> dict[str, str]:
    """Placeholder endpoint reserved for Vertical Slice 5."""
    raise AppError(
        status_code=501,
        code="TOOL_NOT_IMPLEMENTED",
        user_message="Das Mini-Story- & Rätsel-Spiel (max. 5 Züge) folgt im nächsten Ausbauschritt.",
    )
