from functools import lru_cache
from pathlib import Path
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    database_url: str = "sqlite:///./data/skinai.db"
    jwt_secret_key: str = "development-only-change-this-secret-before-deployment"
    access_token_expire_minutes: int = 60 * 24 * 7
    cors_origins: str = "http://localhost:8081,http://localhost:19006"
    smtp_host: str | None = None
    smtp_port: int = 587
    smtp_username: str | None = None
    smtp_password: str | None = None
    smtp_sender: str | None = None
    smtp_use_tls: bool = True
    google_client_ids: str = ""

    model_config = SettingsConfigDict(env_file=Path(__file__).resolve().parents[2] / ".env", env_file_encoding="utf-8", extra="ignore")

    @property
    def allowed_origins(self) -> list[str]:
        return [origin.strip() for origin in self.cors_origins.split(",") if origin.strip()]

    @property
    def smtp_configured(self) -> bool:
        return bool(self.smtp_host and self.smtp_sender and self.smtp_username and self.smtp_password)

    @property
    def allowed_google_client_ids(self) -> list[str]:
        return [client_id.strip() for client_id in self.google_client_ids.split(",") if client_id.strip()]


@lru_cache
def get_settings() -> Settings:
    return Settings()


settings = get_settings()
