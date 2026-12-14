"""Pydantic schemas for Tool 5: Stateless 5-Turn Interactive Story & Mystery Game."""

from typing import Literal
from pydantic import BaseModel, ConfigDict, Field, field_validator

StoryGenre = Literal["detective", "what_if"]
MAX_STORY_TURNS = 5


class StoryHistoryItem(BaseModel):
    """Compact stateless turn digest passed back from browser sessionStorage."""

    model_config = ConfigDict(extra="forbid")

    turn: int = Field(..., ge=1, le=4)
    action: str = Field(..., min_length=2, max_length=350)
    outcome_summary: str = Field(..., min_length=2, max_length=450)


class StoryTurnRequest(BaseModel):
    """Strict request payload for POST /api/story/turn (hard-capped at turns 1..5)."""

    model_config = ConfigDict(extra="forbid")

    genre: StoryGenre = Field(default="detective")
    premise: str = Field(
        ...,
        min_length=10,
        max_length=350,
        description="Core case premise or what-if scenario.",
    )
    turn: int = Field(
        ...,
        ge=1,
        le=MAX_STORY_TURNS,
        description="Current turn index strictly bounded between 1 and 5.",
    )
    player_action: str = Field(
        ...,
        min_length=2,
        max_length=350,
        description="Chosen option or custom action for the current turn.",
    )
    history: list[StoryHistoryItem] = Field(
        default_factory=list,
        max_length=4,
        description="Previous turn digests (length must equal turn - 1).",
    )

    @field_validator("premise", "player_action")
    @classmethod
    def strip_text_fields(cls, value: str) -> str:
        cleaned = value.strip()
        if len(cleaned) < 2:
            raise ValueError("Text field cannot be empty.")
        return cleaned

    @field_validator("premise")
    @classmethod
    def check_premise_length(cls, value: str) -> str:
        if len(value) < 10:
            raise ValueError("Premise must contain at least 10 non-whitespace characters.")
        return value


class StoryLlmTurnOutput(BaseModel):
    """Constrained JSON output from Gemini for a single narrative turn."""

    scene_title: str = Field(..., min_length=2, max_length=180)
    narrative: str = Field(..., min_length=20, max_length=1800)
    discovered_clue: str = Field(..., min_length=3, max_length=320)
    history_summary: str = Field(..., min_length=5, max_length=350)
    choices: list[str] = Field(default_factory=list)
    ending_verdict: str = Field(default="", max_length=400)


class StoryTurnResponse(BaseModel):
    """Stateless turn state returned to the browser client."""

    turn: int = Field(..., ge=1, le=MAX_STORY_TURNS)
    max_turns: int = Field(default=MAX_STORY_TURNS)
    remaining_turns: int = Field(..., ge=0, le=4)
    phase_label: str
    scene_title: str
    narrative: str
    discovered_clue: str
    history_summary: str
    choices: list[str]
    is_ending: bool
    ending_verdict: str
