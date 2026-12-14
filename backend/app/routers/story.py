"""Router for Tool 5: Mini-Story & Mystery Game (POST /api/story/turn)."""

from fastapi import APIRouter, Depends, Request

from app.config import Settings, get_settings
from app.llm_client import GeminiClient
from app.schemas.story import StoryTurnRequest, StoryTurnResponse
from app.security import verify_inference_access
from app.services.story_service import play_story_turn_workflow

router = APIRouter(
    prefix="/api/story",
    tags=["story"],
    dependencies=[Depends(verify_inference_access)],
)


def get_llm_client(request: Request) -> GeminiClient:
    """Provide a GeminiClient backed by the shared lifespan HTTP client when available."""
    shared_http = getattr(request.app.state, "http_client", None)
    return GeminiClient(http_client=shared_http)


@router.post("/turn", response_model=StoryTurnResponse)
async def play_story_turn(
    payload: StoryTurnRequest,
    settings: Settings = Depends(get_settings),
    llm_client: GeminiClient = Depends(get_llm_client),
) -> StoryTurnResponse:
    """Advance the stateless interactive mystery or what-if game by one turn (capped at 5 turns)."""
    return await play_story_turn_workflow(
        payload=payload,
        settings=settings,
        llm_client=llm_client,
    )
