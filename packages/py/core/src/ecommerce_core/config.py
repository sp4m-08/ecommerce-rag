from functools import lru_cache

from pydantic import Field
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    app_env: str = "development"
    secret_key: str = Field(min_length=16)
    database_url: str
    database_url_direct: str
    redis_url: str
    llm_provider: str = "anthropic"
    llm_model_fast: str = "unset"
    llm_model_strong: str = "unset"
    anthropic_api_key: str = ""
    sentry_dsn: str = ""
    otel_exporter_otlp_endpoint: str = ""


@lru_cache(maxsize=1)
def get_settings() -> Settings:
    return Settings()
