"""Pydantic schemas for Tool 3: Household & Subscription Cost Mirror."""

from typing import Literal
from pydantic import BaseModel, ConfigDict, Field, field_validator

BillingCycle = Literal["monthly", "quarterly", "yearly"]
ExpenseCategory = Literal[
    "housing_energy",
    "subscriptions_media",
    "insurance_finance",
    "mobility",
    "lifestyle_other",
]
OptimizationFlag = Literal["ok", "review", "high_potential"]


class CostsAnalyzeRequest(BaseModel):
    """Strict request payload for POST /api/costs/analyze."""

    model_config = ConfigDict(extra="forbid")

    raw_expenses: str = Field(
        ...,
        min_length=8,
        max_length=6000,
        description="Free-form German list of fixed expenses and subscriptions.",
    )
    monthly_net_income: float | None = Field(
        default=None,
        gt=0,
        le=250000,
        description="Optional monthly net household income in EUR for ratio calculation.",
    )

    @field_validator("raw_expenses")
    @classmethod
    def normalize_raw_expenses(cls, value: str) -> str:
        cleaned = value.strip()
        if len(cleaned) < 8:
            raise ValueError("Expense text must contain at least 8 non-whitespace characters.")
        return cleaned


class ExtractedExpenseItem(BaseModel):
    """Stage 1 LLM-extracted expense line item prior to deterministic Python normalization."""

    name: str = Field(..., min_length=1, max_length=140)
    amount: float = Field(..., gt=0, le=500000)
    billing_cycle: BillingCycle
    category: ExpenseCategory
    is_subscription: bool
    optimization_flag: OptimizationFlag
    saving_tip: str = Field(..., min_length=2, max_length=320)
    estimated_monthly_saving: float = Field(default=0.0, ge=0, le=50000)


class CostsLlmExtraction(BaseModel):
    """Stage 1 structured LLM extraction output."""

    summary: str = Field(..., min_length=10, max_length=900)
    items: list[ExtractedExpenseItem] = Field(default_factory=list)
    top_recommendations: list[str] = Field(default_factory=list)

    @field_validator("items")
    @classmethod
    def cap_items(cls, value: list[ExtractedExpenseItem]) -> list[ExtractedExpenseItem]:
        return value[:25]

    @field_validator("top_recommendations")
    @classmethod
    def cap_recommendations(cls, value: list[str]) -> list[str]:
        return [rec.strip() for rec in value if rec and rec.strip()][:5]


class NormalizedExpenseItem(BaseModel):
    """Stage 2 deterministically normalized expense item with exact monthly and yearly amounts."""

    name: str
    raw_amount: float
    billing_cycle: BillingCycle
    monthly_amount: float
    yearly_amount: float
    category: ExpenseCategory
    is_subscription: bool
    optimization_flag: OptimizationFlag
    saving_tip: str
    estimated_monthly_saving: float


class CategorySummary(BaseModel):
    """Deterministic category total and percentage share."""

    category: ExpenseCategory
    label: str
    monthly_total: float
    yearly_total: float
    share_percent: float
    item_count: int


class CostsTotals(BaseModel):
    """Deterministic overall household and subscription totals computed in Python."""

    total_monthly: float
    total_yearly: float
    subscriptions_monthly: float
    subscriptions_yearly: float
    subscription_count: int
    potential_monthly_savings: float
    potential_yearly_savings: float
    income_ratio_percent: float | None = None


class CostsAnalyzeResponse(BaseModel):
    """Final hybrid response returned by POST /api/costs/analyze."""

    summary: str
    totals: CostsTotals
    category_breakdown: list[CategorySummary]
    items: list[NormalizedExpenseItem]
    top_recommendations: list[str]
