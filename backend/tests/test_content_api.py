"""TDD test suite for Tool 2: Structured Content Workflow (POST /api/content/generate)."""

from fastapi.testclient import TestClient
import pytest

from app.config import Settings, get_settings
from app.main import create_app
from app.routers.content import get_llm_client
from app.schemas.content import (
    ContentLlmDraft,
    DraftSection,
    GeoFaqItem,
    GeoOptimization,
    OutlineItem,
    SeoOptimization,
)
from app.security import CLIENT_HEADER_EXPECTED, CLIENT_HEADER_NAME, rate_limiter

VALID_HEADERS = {
    "Origin": "http://localhost:5173",
    CLIENT_HEADER_NAME: CLIENT_HEADER_EXPECTED,
}


class FakeContentGeminiClient:
    """Deterministic mock LLM client returning structured content draft stage output."""

    async def generate_structured(self, **_kwargs) -> ContentLlmDraft:
        return ContentLlmDraft(
            title="Strukturierte KI-Workflows im Mittelstand erfolgreich einführen",
            outline=[
                OutlineItem(
                    heading="Warum freie Chat-Prompts im Alltag scheitern",
                    key_takeaway="Fehlende Validierung führt zu inkonsistenten Ergebnissen.",
                ),
                OutlineItem(
                    heading="Mehrstufige Pipelines mit festen Schemata",
                    key_takeaway="Kombination aus LLM-Synthese und deterministischer Code-Prüfung.",
                ),
            ],
            draft_sections=[
                DraftSection(
                    heading="Warum freie Chat-Prompts im Alltag scheitern",
                    body=(
                        "Viele Unternehmen starten ihre ersten KI- Experimente mit offenen "
                        "Chat-Oberflächen. Im produktiven Tagesgeschäft fehlen dabei jedoch "
                        "verlässliche Strukturen und reproduzierbare Qualitätskriterien."
                    ),
                ),
                DraftSection(
                    heading="Mehrstufige Pipelines mit festen Schemata",
                    body=(
                        "Wenn du Sprachmodelle über klar typisierte Schnittstellen anbindest "
                        "und Ergebnisse in Python nachprüfst, sinkt die Fehlerquote drastisch."
                    ),
                ),
            ],
            seo=SeoOptimization(
                meta_title="KI-Workflows im Mittelstand: Leitfaden für Entscheider",
                meta_description=(
                    "Erfahre, wie strukturierte KI-Workflows mit klaren Schemata verlässliche "
                    "Ergebnisse im Unternehmensalltag liefern."
                ),
                primary_keyword="KI-Workflows Mittelstand",
                secondary_keywords=["Strukturierte LLM-Pipelines", "KI Automatisierung"],
            ),
            geo=GeoOptimization(
                direct_answer_snippet=(
                    "Strukturierte KI-Workflows verbinden die Sprachverarbeitung moderner LLMs "
                    "mit festen Datenmodellen und deterministischen Code-Prüfungen, um verlässliche "
                    "und reproduzierbare Ergebnisse in Geschäftsprozessen sicherzustellen."
                ),
                key_facts=[
                    "Typisierte JSON-Schemata verhindern unstrukturierte Freitext-Ausreißer.",
                    "Deterministische Nachprüfungen garantieren exakte Längen- und Formatvorgaben.",
                ],
                faq_pairs=[
                    GeoFaqItem(
                        question="Was unterscheidet einen KI-Workflow von einem Chatbot?",
                        answer=(
                            "Ein KI-Workflow zerlegt Aufgaben in definierte Schritte mit fester "
                            "Ein- und Ausgabevalidierung statt offener Konversation."
                        ),
                    )
                ],
            ),
        )


@pytest.fixture()
def content_client() -> TestClient:
    rate_limiter._buckets.clear()
    test_settings = Settings(
        GEMINI_API_KEY="test-dummy-key",
        GEMINI_MODEL="gemini-3.1-flash-lite",
        ALLOWED_ORIGINS="https://portfolio.mohandeszadeh.com,http://localhost:5173",
        RATE_LIMIT_PER_MINUTE=5,
        MAX_INPUT_CHARS=400,
    )
    app = create_app()
    app.dependency_overrides[get_settings] = lambda: test_settings
    app.dependency_overrides[get_llm_client] = lambda: FakeContentGeminiClient()
    return TestClient(app)


def test_content_generate_blocks_direct_access(content_client: TestClient) -> None:
    response = content_client.post(
        "/api/content/generate",
        json={"topic": "Strukturierte KI-Workflows im Mittelstand"},
    )
    assert response.status_code == 403
    assert response.json()["error"]["code"] == "DIRECT_ACCESS_FORBIDDEN"


def test_content_generate_returns_multistage_validated_output(content_client: TestClient) -> None:
    response = content_client.post(
        "/api/content/generate",
        headers=VALID_HEADERS,
        json={
            "topic": "Strukturierte KI-Workflows im Mittelstand",
            "key_points": "- Unterschied Chatbot vs. Pipeline\n- Pydantic Validierung",
            "content_format": "blog_article",
            "tone": "practical",
            "target_audience": "CTOs & Projektleiter",
        },
    )
    assert response.status_code == 200
    data = response.json()

    assert data["title"].startswith("Strukturierte KI-Workflows")
    assert len(data["outline"]) == 2
    assert len(data["draft_sections"]) == 2
    assert data["seo"]["primary_keyword"] == "KI-Workflows Mittelstand"
    assert len(data["geo"]["faq_pairs"]) == 1

    # Verify deterministic Python Stage 2 Quality Gate metrics
    gate = data["quality_gate"]
    assert gate["word_count"] > 25
    assert gate["reading_time_minutes"] >= 1
    assert gate["meta_title_length"] == len(data["seo"]["meta_title"])
    assert gate["meta_description_length"] == len(data["seo"]["meta_description"])
    assert len(gate["checks_passed"]) >= 3


def test_content_generate_enforces_max_input_chars(content_client: TestClient) -> None:
    response = content_client.post(
        "/api/content/generate",
        headers=VALID_HEADERS,
        json={
            "topic": "KI-Workflows in der Praxis",
            "key_points": "X" * 420,
        },
    )
    assert response.status_code == 422
    assert response.json()["error"]["code"] == "INPUT_TOO_LONG"


def test_content_generate_rejects_short_topic_or_extra_fields(content_client: TestClient) -> None:
    short_resp = content_client.post(
        "/api/content/generate",
        headers=VALID_HEADERS,
        json={"topic": "KI"},
    )
    assert short_resp.status_code == 422
    assert short_resp.json()["error"]["code"] == "INVALID_INPUT"

    extra_resp = content_client.post(
        "/api/content/generate",
        headers=VALID_HEADERS,
        json={"topic": "KI-Workflows im Unternehmen", "unexpected_field": True},
    )
    assert extra_resp.status_code == 422
    assert extra_resp.json()["error"]["code"] == "INVALID_INPUT"
