"""TDD test suite for Tool 4: Rule- & LLM-Assisted Excuse / Decision Generator (POST /api/excuses/generate)."""

from fastapi.testclient import TestClient
import pytest

from app.config import Settings, get_settings
from app.main import create_app
from app.routers.excuses import get_llm_client
from app.schemas.excuses import BackupFollowUp, ExcusesLlmOutput
from app.security import CLIENT_HEADER_EXPECTED, CLIENT_HEADER_NAME, rate_limiter

VALID_HEADERS = {
    "Origin": "http://localhost:5173",
    CLIENT_HEADER_NAME: CLIENT_HEADER_EXPECTED,
}


class FakeExcusesGeminiClient:
    """Deterministic mock LLM client capturing temperature passed by the rule engine."""

    def __init__(self) -> None:
        self.last_temperature: float | None = None

    async def generate_structured(self, **kwargs) -> ExcusesLlmOutput:
        self.last_temperature = kwargs.get("temperature")
        return ExcusesLlmOutput(
            headline="Das Firmware-Update der Kaffeemaschine hat das WLAN gekapert",
            primary_text=(
                "Hey zusammen, ich bin in 15 Minuten im Call – mein smarter Wasserkocher "
                "hat gerade ein ungeplantes Sicherheits-Update über den Router erzwungen."
            ),
            backup_followup=BackupFollowUp(
                critical_question=" hättest du nicht einfach den Hotspot vom Handy nutzen können?",
                smooth_reply=(
                    "Genau darüber verbinde ich mich gerade – das Handy wollte nur vorher "
                    "noch bestätigen, dass der Wasserkocher kein Firmennetzwerk ist."
                ),
            ),
            safer_alternative=(
                "Guten Morgen zusammen, mein Heimnetzwerk musste gerade kurz neu gestartet "
                "werden – ich bin in wenigen Minuten im Meeting."
            ),
            raw_credibility_estimate=40,
        )


@pytest.fixture()
def fake_llm() -> FakeExcusesGeminiClient:
    return FakeExcusesGeminiClient()


@pytest.fixture()
def excuses_client(fake_llm: FakeExcusesGeminiClient) -> TestClient:
    rate_limiter._buckets.clear()
    test_settings = Settings(
        GEMINI_API_KEY="test-dummy-key",
        GEMINI_MODEL="gemini-3.1-flash-lite",
        ALLOWED_ORIGINS="https://tools.mohandeszadeh.com,http://localhost:5173",
        RATE_LIMIT_PER_MINUTE=5,
        MAX_INPUT_CHARS=300,
    )
    app = create_app()
    app.dependency_overrides[get_settings] = lambda: test_settings
    app.dependency_overrides[get_llm_client] = lambda: fake_llm
    return TestClient(app)


def test_excuses_generate_blocks_direct_access(excuses_client: TestClient) -> None:
    response = excuses_client.post(
        "/api/excuses/generate",
        json={"situation": "Ich komme 15 Minuten zu spät zum Standup"},
    )
    assert response.status_code == 403
    assert response.json()["error"]["code"] == "DIRECT_ACCESS_FORBIDDEN"


def test_excuses_rule_engine_steers_temperature_and_credibility(
    excuses_client: TestClient,
    fake_llm: FakeExcusesGeminiClient,
) -> None:
    # Level 1: low temperature, high credibility band
    low_resp = excuses_client.post(
        "/api/excuses/generate",
        headers=VALID_HEADERS,
        json={
            "mode": "excuse",
            "situation": "Ich komme 15 Minuten zu spät zum Montags-Standup.",
            "audience": "boss_team",
            "absurdity_level": 1,
        },
    )
    assert low_resp.status_code == 200
    low_data = low_resp.json()
    assert fake_llm.last_temperature == pytest.approx(0.25)
    assert low_data["rule_engine"]["applied_temperature"] == pytest.approx(0.25)
    assert low_data["rule_engine"]["credibility_score"] >= 80
    assert len(low_data["rule_engine"]["applied_constraints"]) >= 2

    # Level 5: high creative temperature, low credibility / humor-first band
    high_resp = excuses_client.post(
        "/api/excuses/generate",
        headers=VALID_HEADERS,
        json={
            "mode": "decision",
            "situation": "Soll ich heute noch joggen gehen oder lieber auf dem Sofa lesen?",
            "audience": "friends_family",
            "absurdity_level": 5,
        },
    )
    assert high_resp.status_code == 200
    high_data = high_resp.json()
    assert fake_llm.last_temperature == pytest.approx(0.95)
    assert high_data["rule_engine"]["applied_temperature"] == pytest.approx(0.95)
    assert high_data["rule_engine"]["credibility_score"] <= 25
    assert high_data["rule_engine"]["mode"] == "decision"


def test_excuses_enforces_max_input_chars(excuses_client: TestClient) -> None:
    response = excuses_client.post(
        "/api/excuses/generate",
        headers=VALID_HEADERS,
        json={"situation": "Zu spät weil " * 35},
    )
    assert response.status_code == 422
    assert response.json()["error"]["code"] == "INPUT_TOO_LONG"


def test_excuses_rejects_invalid_absurdity_bounds_or_short_text(
    excuses_client: TestClient,
) -> None:
    invalid_level = excuses_client.post(
        "/api/excuses/generate",
        headers=VALID_HEADERS,
        json={
            "situation": "Ich habe den Termin komplett verwechselt.",
            "absurdity_level": 6,
        },
    )
    assert invalid_level.status_code == 422
    assert invalid_level.json()["error"]["code"] == "INVALID_INPUT"

    too_short = excuses_client.post(
        "/api/excuses/generate",
        headers=VALID_HEADERS,
        json={"situation": "ups"},
    )
    assert too_short.status_code == 422
    assert too_short.json()["error"]["code"] == "INVALID_INPUT"
