"""Pydantic schemas for Tool 2: Multi-Stage Structured Content Workflow."""

from typing import Literal
from pydantic import BaseModel, ConfigDict, Field, field_validator

ContentFormat = Literal["blog_article", "linkedin_post", "landing_page"]
ContentTone = Literal["practical", "professional", "executive"]


class ContentGenerateRequest(BaseModel):
    """Strict request payload for POST /api/content/generate."""

    model_config = ConfigDict(extra="forbid")

    topic: str = Field(
        ...,
        min_length=5,
        max_length=300,
        description="Core topic or working headline for the content draft.",
    )
    key_points: str = Field(
        default="",
        max_length=3500,
        description="Optional bullet points, facts, or arguments to weave into the draft.",
    )
    content_format: ContentFormat = Field(default="blog_article")
    tone: ContentTone = Field(default="practical")
    target_audience: str = Field(
        default="Entscheider & Fachkräfte",
        min_length=2,
        max_length=160,
    )

    @field_validator("topic", "target_audience")
    @classmethod
    def strip_required_text(cls, value: str) -> str:
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("Field cannot be empty.")
        return cleaned

    @field_validator("topic")
    @classmethod
    def check_topic_min_len(cls, value: str) -> str:
        if len(value) < 5:
            raise ValueError("Topic must contain at least 5 non-whitespace characters.")
        return value

    @field_validator("key_points")
    @classmethod
    def normalize_key_points(cls, value: str) -> str:
        return value.strip()


class OutlineItem(BaseModel):
    """Structured outline section with core message."""

    heading: str = Field(..., min_length=1, max_length=400)
    key_takeaway: str = Field(..., min_length=1, max_length=800)


class DraftSection(BaseModel):
    """Formatted content section of the generated draft."""

    heading: str = Field(..., min_length=1, max_length=400)
    body: str = Field(..., min_length=5, max_length=5000)


class SeoOptimization(BaseModel):
    """Search Engine Optimization metadata block."""

    meta_title: str = Field(..., min_length=2, max_length=250)
    meta_description: str = Field(..., min_length=5, max_length=500)
    primary_keyword: str = Field(..., min_length=1, max_length=160)
    secondary_keywords: list[str] = Field(default_factory=list)

    @field_validator("secondary_keywords")
    @classmethod
    def cap_secondary_keywords(cls, value: list[str]) -> list[str]:
        return [kw.strip() for kw in value if kw and kw.strip()][:5]


class GeoFaqItem(BaseModel):
    """Question-answer pair optimized for AI Answer Engines (GEO)."""

    question: str = Field(..., min_length=3, max_length=400)
    answer: str = Field(..., min_length=3, max_length=1200)


class GeoOptimization(BaseModel):
    """Generative Engine Optimization (GEO) block for AI search citations."""

    direct_answer_snippet: str = Field(..., min_length=10, max_length=1500)
    key_facts: list[str] = Field(default_factory=list)
    faq_pairs: list[GeoFaqItem] = Field(default_factory=list)

    @field_validator("key_facts")
    @classmethod
    def cap_key_facts(cls, value: list[str]) -> list[str]:
        return [fact.strip() for fact in value if fact and fact.strip()][:4]

    @field_validator("faq_pairs")
    @classmethod
    def cap_faq_pairs(cls, value: list[GeoFaqItem]) -> list[GeoFaqItem]:
        return value[:3]


class ContentLlmDraft(BaseModel):
    """Stage 1 structured LLM synthesis output prior to deterministic Python validation."""

    title: str = Field(..., min_length=2, max_length=400)
    outline: list[OutlineItem] = Field(..., min_length=1)
    draft_sections: list[DraftSection] = Field(..., min_length=1)
    seo: SeoOptimization
    geo: GeoOptimization

    @field_validator("outline")
    @classmethod
    def cap_outline(cls, value: list[OutlineItem]) -> list[OutlineItem]:
        return value[:5]

    @field_validator("draft_sections")
    @classmethod
    def cap_draft_sections(cls, value: list[DraftSection]) -> list[DraftSection]:
        return value[:5]


class QualityGateReport(BaseModel):
    """Stage 2 deterministic Python validation and formatting metrics."""

    word_count: int = Field(..., ge=1)
    reading_time_minutes: int = Field(..., ge=1)
    meta_title_length: int = Field(..., ge=1)
    meta_description_length: int = Field(..., ge=1)
    checks_passed: list[str] = Field(default_factory=list)


class ContentGenerateResponse(BaseModel):
    """Final multi-stage response returned by POST /api/content/generate."""

    title: str
    outline: list[OutlineItem]
    draft_sections: list[DraftSection]
    seo: SeoOptimization
    geo: GeoOptimization
    quality_gate: QualityGateReport
