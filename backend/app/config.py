"""Application configuration loaded from environment variables."""

from functools import lru_cache
from pathlib import Path
from pydantic import Field
from pydantic_settings import BaseSettings, SettingsConfigDict

_BACKEND_DIR = Path(__file__).resolve().parent.parent
_ROOT_DIR = _BACKEND_DIR.parent


class Settings(BaseSettings):
    """Typed runtime configuration for the stateless portfolio backend."""

    model_config = SettingsConfigDict(
        env_file=(str(_ROOT_DIR / ".env"), str(_BACKEND_DIR / ".env")),
        env_file_encoding="utf-8",
        extra="ignore",
    )

    gemini_api_key: str = Field(default="", alias="GEMINI_API_KEY")
    gemini_model: str = Field(default="gemini-2.5-flash-lite", alias="GEMINI_MODEL")

    allowed_origins: str = Field(
        default="https://portfolio.mohandeszadeh.com,http://localhost:5173",
        alias="ALLOWED_ORIGINS",
    )
    rate_limit_per_minute: int = Field(
        default=10, ge=1, le=300, alias="RATE_LIMIT_PER_MINUTE"
    )
    max_input_chars: int = Field(
        default=4000, ge=200, le=20000, alias="MAX_INPUT_CHARS"
    )

    llm_timeout_seconds: float = Field(
        default=20.0, ge=3.0, le=60.0, alias="LLM_TIMEOUT_SECONDS"
    )
    llm_max_output_tokens: int = Field(
        default=1200, ge=128, le=4096, alias="LLM_MAX_OUTPUT_TOKENS"
    )

    enforce_direct_access_guard: bool = Field(
        default=True, alias="ENFORCE_DIRECT_ACCESS_GUARD"
    )
    enable_docs: bool = Field(default=False, alias="ENABLE_DOCS")

    @property
    def allowed_origins_list(self) -> list[str]:
        """Parse comma-separated origins into normalized URL strings."""
        return [
            origin.strip().rstrip("/")
            for origin in self.allowed_origins.split(",")
            if origin.strip()
        ]


@lru_cache(maxsize=1)
def get_settings() -> Settings:
    """Return cached application settings."""
    return Settings()
