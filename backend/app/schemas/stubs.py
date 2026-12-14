"""Preliminary bounded request schema for Tool 5 stub endpoint."""

from pydantic import BaseModel, ConfigDict, Field


class StoryTurnStubRequest(BaseModel):
    """Bounded request contract for Tool 5: Mini-Story / Mystery Game (strictly capped at 1..5 turns)."""

    model_config = ConfigDict(extra="forbid")

    turn: int = Field(..., ge=1, le=5)
    player_action: str = Field(..., min_length=1, max_length=400)
    history: list[str] = Field(default_factory=list, max_length=5)
