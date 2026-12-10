"""Pydantic schemas for Tool 1: HR Job Posting & Requirements Analyzer."""

from typing import Literal
from pydantic import BaseModel, ConfigDict, Field, field_validator

RoleFocus = Literal["general", "tech", "leadership"]
FindingCategory = Literal["buzzword", "ambiguity", "bias_risk", "wishful_thinking"]
FindingSeverity = Literal["low", "medium", "high"]


class HRCheckRequest(BaseModel):
    """Strict request payload for POST /api/hr/check."""

    model_config = ConfigDict(extra="forbid")

    job_text: str = Field(
        ...,
        min_length=30,
        max_length=10000,
        description="Job posting or requirements text to analyze.",
    )
    role_focus: RoleFocus = Field(
        default="general",
        description="Optional domain lens for tailored evaluation.",
    )

    @field_validator("job_text")
    @classmethod
    def normalize_job_text(cls, value: str) -> str:
        cleaned = value.strip()
        if len(cleaned) < 30:
            raise ValueError("Job text must contain at least 30 non-whitespace characters.")
        return cleaned


class HRScoreBreakdown(BaseModel):
    """Sub-scores evaluating core quality dimensions of a job posting."""

    specificity: int = Field(..., ge=0, le=100)
    inclusivity: int = Field(..., ge=0, le=100)
    structure: int = Field(..., ge=0, le=100)

    @field_validator("specificity", "inclusivity", "structure", mode="before")
    @classmethod
    def clamp_score(cls, value: int | float) -> int:
        return max(0, min(100, int(round(float(value)))))


class HRFinding(BaseModel):
    """Individual issue detected in the job posting with concrete improvement."""

    category: FindingCategory
    severity: FindingSeverity
    quote: str = Field(..., min_length=1, max_length=400)
    explanation: str = Field(..., min_length=5, max_length=800)
    suggestion: str = Field(..., min_length=5, max_length=800)


class HRCheckResponse(BaseModel):
    """Structured analysis result returned by POST /api/hr/check."""

    clarity_score: int = Field(..., ge=0, le=100)
    summary: str = Field(..., min_length=10, max_length=1200)
    score_breakdown: HRScoreBreakdown
    findings: list[HRFinding] = Field(default_factory=list)
    actionable_tips: list[str] = Field(default_factory=list)
    rewritten_excerpt: str = Field(..., min_length=10, max_length=2500)

    @field_validator("clarity_score", mode="before")
    @classmethod
    def clamp_clarity_score(cls, value: int | float) -> int:
        return max(0, min(100, int(round(float(value)))))

    @field_validator("findings")
    @classmethod
    def cap_findings(cls, value: list[HRFinding]) -> list[HRFinding]:
        return value[:8]

    @field_validator("actionable_tips")
    @classmethod
    def cap_tips(cls, value: list[str]) -> list[str]:
        return [tip.strip() for tip in value if tip and tip.strip()][:5]
