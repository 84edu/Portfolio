"""TDD test suite for Tool 3: Household & Subscription Cost Mirror (POST /api/costs/analyze)."""

from fastapi.testclient import TestClient
import pytest

from app.config import Settings, get_settings
from app.main import create_app
from app.routers.costs import get_llm_client
from app.schemas.costs import CostsLlmExtraction, ExtractedExpenseItem
from app.security import CLIENT_HEADER_EXPECTED, CLIENT_HEADER_NAME, rate_limiter

VALID_HEADERS = {
    "Origin": "http://localhost:5173",
    CLIENT_HEADER_NAME: CLIENT_HEADER_EXPECTED,
}


class FakeCostsGeminiClient:
    """Deterministic mock LLM client returning extracted raw expense items."""

    async def generate_structured(self, **_kwargs) -> CostsLlmExtraction:
        return CostsLlmExtraction(
            summary="Deine Fixkosten sind solide strukturiert, bieten aber bei Streaming und Fitness klares Sparpotenzial.",
            items=[
                ExtractedExpenseItem(
                    name="Warmmiete",
                    amount=950.0,
                    billing_cycle="monthly",
                    category="housing_energy",
                    is_subscription=False,
                    optimization_flag="ok",
                    saving_tip="Größter Fixkostenblock im üblichen Rahmen.",
                    estimated_monthly_saving=0.0,
                ),
                ExtractedExpenseItem(
                    name="Kfz-Versicherung",
                    amount=600.0,
                    billing_cycle="yearly",
                    category="insurance_finance",
                    is_subscription=True,
                    optimization_flag="review",
                    saving_tip="Jährlicher Tarifvergleich im Herbst spart oft 15-20 %.",
                    estimated_monthly_saving=10.0,
                ),
                ExtractedExpenseItem(
                    name="Rundfunkbeitrag",
                    amount=55.08,
                    billing_cycle="quarterly",
                    category="subscriptions_media",
                    is_subscription=False,
                    optimization_flag="ok",
                    saving_tip="Gesetzlicher Pflichtbeitrag pro Haushalt.",
                    estimated_monthly_saving=0.0,
                ),
                ExtractedExpenseItem(
                    name="Fitnessstudio Premium",
                    amount=49.90,
                    billing_cycle="monthly",
                    category="lifestyle_other",
                    is_subscription=True,
                    optimization_flag="high_potential",
                    saving_tip="Bei seltener Nutzung auf Basis-Tarif wechseln oder kündigen.",
                    estimated_monthly_saving=30.0,
                ),
            ],
            top_recommendations=[
                "Prüfe das kaum genutzte Fitness-Abo (ca. 360 € Ersparnis pro Jahr).",
                "Vergleiche deine Kfz-Versicherung vor dem Stichtag am 30.11.",
            ],
        )


@pytest.fixture()
def costs_client() -> TestClient:
    rate_limiter._buckets.clear()
    test_settings = Settings(
        GEMINI_API_KEY="test-dummy-key",
        GEMINI_MODEL="gemini-3.1-flash-lite",
        ALLOWED_ORIGINS="https://tools.mohandeszadeh.com,http://localhost:5173",
        RATE_LIMIT_PER_MINUTE=5,
        MAX_INPUT_CHARS=400,
    )
    app = create_app()
    app.dependency_overrides[get_settings] = lambda: test_settings
    app.dependency_overrides[get_llm_client] = lambda: FakeCostsGeminiClient()
    return TestClient(app)


def test_costs_analyze_blocks_direct_access(costs_client: TestClient) -> None:
    response = costs_client.post(
        "/api/costs/analyze",
        json={"raw_expenses": "Miete 950€, Netflix 13,99€"},
    )
    assert response.status_code == 403
    assert response.json()["error"]["code"] == "DIRECT_ACCESS_FORBIDDEN"


def test_costs_analyze_computes_exact_python_totals_and_cycles(costs_client: TestClient) -> None:
    response = costs_client.post(
        "/api/costs/analyze",
        headers=VALID_HEADERS,
        json={
            "raw_expenses": "Warmmiete 950€ mtl, Kfz 600€ jährlich, GEZ 55,08€ Quartal, Fitness 49,90€",
            "monthly_net_income": 3000.0,
        },
    )
    assert response.status_code == 200
    data = response.json()

    # Expected monthly math: 950.00 + (600/12 = 50.00) + (55.08/3 = 18.36) + 49.90 = 1068.26
    totals = data["totals"]
    assert totals["total_monthly"] == pytest.approx(1068.26, abs=0.01)
    assert totals["total_yearly"] == pytest.approx(1068.26 * 12, abs=0.05)

    # Subscriptions: Kfz (50.00) + Fitness (49.90) = 99.90 monthly, count = 2
    assert totals["subscriptions_monthly"] == pytest.approx(99.90, abs=0.01)
    assert totals["subscription_count"] == 2

    # Savings: 10.00 + 30.00 = 40.00 monthly, 480.00 yearly
    assert totals["potential_monthly_savings"] == pytest.approx(40.00, abs=0.01)
    assert totals["potential_yearly_savings"] == pytest.approx(480.00, abs=0.01)

    # Income ratio: 1068.26 / 3000.0 * 100 = 35.6%
    assert totals["income_ratio_percent"] == pytest.approx(35.6, abs=0.1)

    # Category shares must sum to ~100% and be sorted descending by monthly spend
    categories = data["category_breakdown"]
    assert len(categories) == 4
    assert categories[0]["category"] == "housing_energy"
    assert sum(cat["share_percent"] for cat in categories) == pytest.approx(100.0, abs=0.2)


def test_costs_analyze_enforces_max_input_chars(costs_client: TestClient) -> None:
    response = costs_client.post(
        "/api/costs/analyze",
        headers=VALID_HEADERS,
        json={"raw_expenses": "Miete 900 Euro\n" * 35},
    )
    assert response.status_code == 422
    assert response.json()["error"]["code"] == "INPUT_TOO_LONG"


def test_costs_analyze_rejects_invalid_payloads(costs_client: TestClient) -> None:
    short_resp = costs_client.post(
        "/api/costs/analyze",
        headers=VALID_HEADERS,
        json={"raw_expenses": "10€"},
    )
    assert short_resp.status_code == 422
    assert short_resp.json()["error"]["code"] == "INVALID_INPUT"

    negative_income_resp = costs_client.post(
        "/api/costs/analyze",
        headers=VALID_HEADERS,
        json={"raw_expenses": "Warmmiete 950 Euro monatlich", "monthly_net_income": -500},
    )
    assert negative_income_resp.status_code == 422
    assert negative_income_resp.json()["error"]["code"] == "INVALID_INPUT"
