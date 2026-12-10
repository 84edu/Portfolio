"""Preliminary bounded request schemas for Tools 2-5 stub endpoints."""

from pydantic import BaseModel, ConfigDict, Field


class ContentGenerateStubRequest(BaseModel):
    """Bounded request contract for Tool 2: Content Workflow."""

    model_config = ConfigDict(extra="forbid")

    topic: str = Field(..., min_length=3, max_length=500)
    bullet_points: list[str] = Field(default_factory=list, max_length=12)


class CostsAnalyzeStubRequest(BaseModel):
    """Bounded request contract for Tool 3: Expense & Subscription Mirror."""

    model_config = ConfigDict(extra="forbid")

    raw_expenses: str = Field(..., min_length=5, max_length=3000)


class ExcusesGenerateStubRequest(BaseModel):
    """Bounded request contract for Tool 4: Absurd Decision / Excuse Generator."""

    model_config = ConfigDict(extra="forbid")

    situation: str = Field(..., min_length=5, max_length=600)
    absurdity_level: int = Field(default=3, ge=1, le=5)


class StoryTurnStubRequest(BaseModel):
    """Bounded request contract for Tool 5: Mini-Story / Mystery Game (strictly capped at 1..5 turns)."""

    model_config = ConfigDict(extra="forbid")

    turn: int = Field(..., ge=1, le=5)
    player_action: str = Field(..., min_length=1, max_length=400)
    history: list[str] = Field(default_factory=list, max_length=5)
