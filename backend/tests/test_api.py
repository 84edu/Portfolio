"""Unit tests for backend security guardrails, health endpoint, HR slice, and stub routes."""

from fastapi.testclient import TestClient
import pytest

from app.config import Settings, get_settings
from app.main import create_app
from app.routers.hr import get_llm_client
from app.schemas.hr import HRCheckResponse, HRFinding, HRScoreBreakdown
from app.security import CLIENT_HEADER_EXPECTED, CLIENT_HEADER_NAME, rate_limiter

VALID_HEADERS = {
    "Origin": "http://localhost:5173",
    CLIENT_HEADER_NAME: CLIENT_HEADER_EXPECTED,
}

SAMPLE_JOB_AD = (
    "Wir suchen ab sofort einen belastbaren Rockstar Full-Stack Developer (m/w/d) "
    "für unser junges, dynamisches Team! Du bringst 100% Hands-on-Mentalität mit."
)


class FakeGeminiClient:
    """Deterministic mock LLM client for offline unit testing."""

    async def generate_structured(self, **_kwargs) -> HRCheckResponse:
        return HRCheckResponse(
            clarity_score=44,
            summary="Deine Anzeige enthält typische Buzzwords und ein Alters-Bias-Risiko.",
            score_breakdown=HRScoreBreakdown(specificity=40, inclusivity=35, structure=57),
            findings=[
                HRFinding(
                    category="bias_risk",
                    severity="high",
                    quote="junges, dynamisches Team",
                    explanation="Diese Formulierung kann Ältere abschrecken und birgt ein AGG-Risiko.",
                    suggestion="eingespieltes, kollegiales Produktteam mit kurzen Entscheidungswegen",
                )
            ],
            actionable_tips=[
                "Ersetze 'Rockstar' durch konkrete Aufgaben im Alltag.",
                "Trenne Pflichtanforderungen klar von Bonus-Skills.",
            ],
            rewritten_excerpt=(
                "Wir suchen eine/n Full-Stack Software Engineer (m/w/d) für unser "
                "interdisziplinäres Produktteam."
            ),
        )


@pytest.fixture()
def test_client() -> TestClient:
    rate_limiter._buckets.clear()
    test_settings = Settings(
        GEMINI_API_KEY="test-dummy-key",
        GEMINI_MODEL="gemini-2.5-flash-lite",
        ALLOWED_ORIGINS="https://portfolio.mohandeszadeh.com,http://localhost:5173",
        RATE_LIMIT_PER_MINUTE=3,
        MAX_INPUT_CHARS=300,
    )
    app = create_app()
    app.dependency_overrides[get_settings] = lambda: test_settings
    app.dependency_overrides[get_llm_client] = lambda: FakeGeminiClient()
    return TestClient(app)


def test_health_endpoint(test_client: TestClient) -> None:
    response = test_client.get("/api/health")
    assert response.status_code == 200
    assert response.json() == {"status": "ok"}


def test_direct_access_blocked_without_origin_or_header(test_client: TestClient) -> None:
    response = test_client.post("/api/hr/check", json={"job_text": SAMPLE_JOB_AD})
    assert response.status_code == 403
    assert response.json()["error"]["code"] == "DIRECT_ACCESS_FORBIDDEN"


def test_hr_check_returns_structured_analysis(test_client: TestClient) -> None:
    response = test_client.post(
        "/api/hr/check",
        headers=VALID_HEADERS,
        json={"job_text": SAMPLE_JOB_AD, "role_focus": "tech"},
    )
    assert response.status_code == 200
    data = response.json()
    assert data["clarity_score"] == 44
    assert len(data["findings"]) == 1
    assert data["findings"][0]["category"] == "bias_risk"


def test_hr_check_enforces_max_input_chars(test_client: TestClient) -> None:
    oversized_text = "A" * 350
    response = test_client.post(
        "/api/hr/check",
        headers=VALID_HEADERS,
        json={"job_text": oversized_text},
    )
    assert response.status_code == 422
    assert response.json()["error"]["code"] == "INPUT_TOO_LONG"


def test_ip_rate_limiting_blocks_excess_requests(test_client: TestClient) -> None:
    for _ in range(3):
        ok_resp = test_client.post(
            "/api/hr/check",
            headers=VALID_HEADERS,
            json={"job_text": SAMPLE_JOB_AD},
        )
        assert ok_resp.status_code == 200

    blocked_resp = test_client.post(
        "/api/hr/check",
        headers=VALID_HEADERS,
        json={"job_text": SAMPLE_JOB_AD},
    )
    assert blocked_resp.status_code == 429
    assert blocked_resp.json()["error"]["code"] == "RATE_LIMIT_EXCEEDED"
    assert "Retry-After" in blocked_resp.headers


def test_stub_endpoints_and_story_turn_cap(test_client: TestClient) -> None:
    stub_resp = test_client.post(
        "/api/story/turn",
        headers=VALID_HEADERS,
        json={"turn": 2, "player_action": "Ich untersuche den Schreibtisch.", "history": []},
    )
    assert stub_resp.status_code == 501
    assert stub_resp.json()["error"]["code"] == "TOOL_NOT_IMPLEMENTED"

    invalid_turn_resp = test_client.post(
        "/api/story/turn",
        headers=VALID_HEADERS,
        json={"turn": 6, "player_action": "Zu viele Züge", "history": []},
    )
    assert invalid_turn_resp.status_code == 422
    assert invalid_turn_resp.json()["error"]["code"] == "INVALID_INPUT"
