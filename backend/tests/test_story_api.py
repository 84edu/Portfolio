"""TDD test suite for Tool 5: Stateless 5-Turn Story & Mystery Game (POST /api/story/turn)."""

from fastapi.testclient import TestClient
import pytest

from app.config import Settings, get_settings
from app.main import create_app
from app.routers.story import get_llm_client
from app.schemas.story import StoryLlmTurnOutput
from app.security import CLIENT_HEADER_EXPECTED, CLIENT_HEADER_NAME, rate_limiter

VALID_HEADERS = {
    "Origin": "http://localhost:5173",
    CLIENT_HEADER_NAME: CLIENT_HEADER_EXPECTED,
}

SAMPLE_PREMISE = (
    "Der geheime Signaturschlüssel eines Berliner KI-Startups wurde um 02:14 Uhr vor dem Release entwendet."
)


class FakeStoryGeminiClient:
    """Deterministic mock LLM client simulating mid-game and final-turn story beats."""

    async def generate_structured(self, **_kwargs) -> StoryLlmTurnOutput:
        return StoryLlmTurnOutput(
            scene_title="Spuren im Serverraum",
            narrative=(
                "Du betrittst den gekühlten Serverraum im dritten Stock. Auf dem Terminal blinkt "
                "noch eine offene SSH-Sitzung, während an der Zugangstür ein fremder Gast-Transponder "
                "im Protokoll auftaucht."
            ),
            discovered_clue="Zugangs-Log 02:14 Uhr: Gast-Transponder #09 wurde lokal benutzt.",
            history_summary="Im Serverraum wurde Gast-Transponder #09 im Log um 02:14 Uhr entdeckt.",
            choices=[
                "Die aktiven SSH-Befehle auf dem Terminal sichern",
                "Die Ausgabe-Liste für Gast-Transponder #09 am Empfang prüfen",
                "Den Nachtwächter zur Kamera im dritten Stock befragen",
            ],
            ending_verdict="Fall gelöst: Der externe Sicherheitsberater hat den Test-Schlüssel isoliert.",
        )


@pytest.fixture()
def story_client() -> TestClient:
    rate_limiter._buckets.clear()
    test_settings = Settings(
        GEMINI_API_KEY="test-dummy-key",
        GEMINI_MODEL="gemini-3.1-flash-lite",
        ALLOWED_ORIGINS="https://tools.mohandeszadeh.com,http://localhost:5173",
        RATE_LIMIT_PER_MINUTE=10,
        MAX_INPUT_CHARS=600,
    )
    app = create_app()
    app.dependency_overrides[get_settings] = lambda: test_settings
    app.dependency_overrides[get_llm_client] = lambda: FakeStoryGeminiClient()
    return TestClient(app)


def test_story_turn_blocks_direct_access(story_client: TestClient) -> None:
    response = story_client.post(
        "/api/story/turn",
        json={
            "genre": "detective",
            "premise": SAMPLE_PREMISE,
            "turn": 1,
            "player_action": "Ermittlung am Tatort starten",
            "history": [],
        },
    )
    assert response.status_code == 403
    assert response.json()["error"]["code"] == "DIRECT_ACCESS_FORBIDDEN"


def test_story_turn_one_returns_active_choices_and_non_ending_state(
    story_client: TestClient,
) -> None:
    response = story_client.post(
        "/api/story/turn",
        headers=VALID_HEADERS,
        json={
            "genre": "detective",
            "premise": SAMPLE_PREMISE,
            "turn": 1,
            "player_action": "Ermittlung am Tatort starten",
            "history": [],
        },
    )
    assert response.status_code == 200
    data = response.json()
    assert data["turn"] == 1
    assert data["max_turns"] == 5
    assert data["remaining_turns"] == 4
    assert data["is_ending"] is False
    assert data["ending_verdict"] == ""
    assert len(data["choices"]) == 3
    assert data["phase_label"].startswith("Zug 1 / 5")


def test_story_turn_five_enforces_definitive_ending_and_clears_choices(
    story_client: TestClient,
) -> None:
    history = [
        {"turn": i, "action": f"Aktion {i}", "outcome_summary": f"Ergebnis aus Zug {i}"}
        for i in range(1, 5)
    ]
    response = story_client.post(
        "/api/story/turn",
        headers=VALID_HEADERS,
        json={
            "genre": "detective",
            "premise": SAMPLE_PREMISE,
            "turn": 5,
            "player_action": "Ich konfrontiere den Verdächtigen mit dem Transponder-Protokoll.",
            "history": history,
        },
    )
    assert response.status_code == 200
    data = response.json()
    assert data["turn"] == 5
    assert data["remaining_turns"] == 0
    assert data["is_ending"] is True
    assert data["choices"] == []
    assert len(data["ending_verdict"]) > 5
    assert data["phase_label"].startswith("Zug 5 / 5")


def test_story_rejects_turn_above_five_or_mismatched_history(story_client: TestClient) -> None:
    over_cap = story_client.post(
        "/api/story/turn",
        headers=VALID_HEADERS,
        json={
            "genre": "detective",
            "premise": SAMPLE_PREMISE,
            "turn": 6,
            "player_action": "Noch ein Zug",
            "history": [],
        },
    )
    assert over_cap.status_code == 422
    assert over_cap.json()["error"]["code"] == "INVALID_INPUT"

    mismatch = story_client.post(
        "/api/story/turn",
        headers=VALID_HEADERS,
        json={
            "genre": "detective",
            "premise": SAMPLE_PREMISE,
            "turn": 3,
            "player_action": "Sprung ohne Verlauf",
            "history": [],
        },
    )
    assert mismatch.status_code == 422
    assert mismatch.json()["error"]["code"] == "TURN_HISTORY_MISMATCH"


def test_story_enforces_max_input_chars(story_client: TestClient) -> None:
    response = story_client.post(
        "/api/story/turn",
        headers=VALID_HEADERS,
        json={
            "genre": "what_if",
            "premise": "A" * 340,
            "turn": 1,
            "player_action": "B" * 330,
            "history": [],
        },
    )
    assert response.status_code == 422
    assert response.json()["error"]["code"] == "INPUT_TOO_LONG"
