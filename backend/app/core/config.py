from functools import lru_cache
from pydantic_settings import BaseSettings, SettingsConfigDict


def normalize_database_url(raw_url: str) -> str:
    """Normalize Render PostgreSQL URLs for SQLAlchemy 2.0 + psycopg v3."""
    url = raw_url.strip()
    if url.startswith("postgres://"):
        return url.replace("postgres://", "postgresql+psycopg://", 1)
    if url.startswith("postgresql://") and "+psycopg" not in url:
        return url.replace("postgresql://", "postgresql+psycopg://", 1)
    return url


class Settings(BaseSettings):
    app_name: str = "HuyRoom"
    app_env: str = "development"
    debug: bool = True
    secret_key: str = "dev-insecure-secret-key"
    cors_origins: str = "*"

    # SQLite locally, automatically switches to Render PostgreSQL via DATABASE_URL
    database_url: str = "sqlite:///./huyroom.db"

    # Hybrid Compiler (Piston server-side fallback & multi-language)
    piston_api_url: str = "https://emkc.org/api/v2/piston"
    compiler_timeout_seconds: int = 5
    compiler_max_concurrent_jobs: int = 8
    compiler_max_output_chars: int = 8000

    # AI Socratic Hint Provider
    ai_provider: str = "openai_compatible"
    ai_api_base_url: str = "https://api.openai.com/v1"
    ai_api_key: str = ""
    ai_model: str = "gpt-4o-mini"
    ai_hint_rate_limit_seconds: int = 15

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    @property
    def normalized_database_url(self) -> str:
        return normalize_database_url(self.database_url)

    @property
    def is_sqlite(self) -> bool:
        return self.normalized_database_url.startswith("sqlite")

    @property
    def cors_origin_list(self) -> list[str]:
        if self.cors_origins.strip() == "*":
            return ["*"]
        return [o.strip() for o in self.cors_origins.split(",") if o.strip()]


@lru_cache
def get_settings() -> Settings:
    return Settings()
