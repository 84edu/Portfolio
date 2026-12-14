"""Pydantic schemas for Tool 4: Rule- and LLM-Assisted Excuse & Decision Generator."""

from typing import Literal
from pydantic import BaseModel, ConfigDict, Field, field_validator

GeneratorMode = Literal["excuse", "decision"]
TargetAudience = Literal["boss_team", "friends_family", "client_official"]


class ExcusesGenerateRequest(BaseModel):
    """Strict request payload for POST /api/excuses/generate."""

    model_config = ConfigDict(extra="forbid")

    mode: GeneratorMode = Field(default="excuse")
    situation: str = Field(
        ...,
        min_length=6,
        max_length=1000,
        description="Everyday predicament or decision dilemma.",
    )
    audience: TargetAudience = Field(default="boss_team")
    absurdity_level: int = Field(
        default=3,
        ge=1,
        le=5,
        description="Absurdity scale from 1 (grounded) to 5 (cinematic absurdity).",
    )

    @field_validator("situation")
    @classmethod
    def normalize_situation(cls, value: str) -> str:
        cleaned = value.strip()
        if len(cleaned) < 6:
            raise ValueError("Situation must contain at least 6 non-whitespace characters.")
        return cleaned


class BackupFollowUp(BaseModel):
    """Anticipated critical follow-up question and a witty, composed answer."""

    critical_question: str = Field(..., min_length=3, max_length=350)
    smooth_reply: str = Field(..., min_length=3, max_length=600)


class ExcusesLlmOutput(BaseModel):
    """Stage 1 constrained JSON output from Gemini guided by rule constraints."""

    headline: str = Field(..., min_length=3, max_length=220)
    primary_text: str = Field(..., min_length=10, max_length=1200)
    backup_followup: BackupFollowUp
    safer_alternative: str = Field(..., min_length=10, max_length=800)
    raw_credibility_estimate: int = Field(..., ge=0, le=100)


class RuleEngineReport(BaseModel):
    """Deterministic Python rule-engine metadata demonstrating parameter steering."""

    mode: GeneratorMode
    absurdity_level: int = Field(..., ge=1, le=5)
    level_label: str
    applied_temperature: float
    credibility_score: int = Field(..., ge=0, le=100)
    risk_label: str
    applied_constraints: list[str]


class ExcusesGenerateResponse(BaseModel):
    """Final hybrid response returned by POST /api/excuses/generate."""

    headline: str
    primary_text: str
    backup_followup: BackupFollowUp
    safer_alternative: str
    rule_engine: RuleEngineReport
