"""Application configuration using pydantic-settings."""
import os
import secrets
import logging
from pathlib import Path
from pydantic_settings import BaseSettings
from pydantic import model_validator
from functools import lru_cache

_config_logger = logging.getLogger("krishisetu.config")


class Settings(BaseSettings):
    """Application settings loaded from environment variables."""

    # App
    APP_NAME: str = "KrishiSetu"
    APP_VERSION: str = "0.1.0"
    ENVIRONMENT: str = "development"
    DEBUG: bool = False

    # Database — no default; must be provided via .env or environment variable
    DATABASE_URL: str = ""
    DATABASE_TEST_URL: str = ""

    # Security — no default; must be provided via .env or environment variable
    SECRET_KEY: str = ""
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60

    # Rate limiting
    RATE_LIMIT_AUTH: str = "5/minute"
    RATE_LIMIT_DEFAULT: str = "60/minute"

    # CORS
    CORS_ORIGINS: str = "http://localhost:5173"

    @property
    def cors_origins_list(self) -> list[str]:
        return [origin.strip() for origin in self.CORS_ORIGINS.split(",")]

    # File uploads
    UPLOAD_DIR: str = "./storage/uploads"
    MAX_UPLOAD_SIZE_MB: int = 10

    @property
    def max_upload_bytes(self) -> int:
        return self.MAX_UPLOAD_SIZE_MB * 1024 * 1024

    # Video conferencing
    JITSI_DOMAIN: str = "meet.jit.si"
    JITSI_APP_ID: str = ""
    JITSI_APP_SECRET: str = ""

    # Market price sources
    AGMARKNET_BASE_URL: str = "https://agmarknet.gov.in"
    DATA_GOV_IN_API_KEY: str = ""

    # Email (optional)
    SMTP_HOST: str = ""
    SMTP_PORT: int = 587
    SMTP_USER: str = ""
    SMTP_PASSWORD: str = ""
    FROM_EMAIL: str = "noreply@digimandi.in"

    # Logging
    LOG_LEVEL: str = "INFO"

    @model_validator(mode="after")
    def _validate_critical_settings(self):
        """Ensure critical settings are explicitly configured."""
        if not self.DATABASE_URL:
            raise ValueError(
                "DATABASE_URL is required. Set it in your .env file or as an "
                "environment variable (e.g. postgresql://user:pass@host:5432/dbname)."
            )
        if not self.SECRET_KEY:
            if self.ENVIRONMENT == "production":
                raise ValueError(
                    "SECRET_KEY must be set in production. Generate one with: "
                    "python -c \"import secrets; print(secrets.token_urlsafe(64))\""
                )
            self.SECRET_KEY = secrets.token_urlsafe(64)
            _config_logger.warning(
                "SECRET_KEY not configured — generated a random ephemeral key. "
                "Sessions will not survive restarts. Set SECRET_KEY in your .env file."
            )
        if len(self.SECRET_KEY) < 32:
            raise ValueError(
                "SECRET_KEY is too short (minimum 32 characters). Generate one with: "
                "python -c \"import secrets; print(secrets.token_urlsafe(64))\""
            )
        return self

    model_config = {
        "env_file": str(Path(__file__).resolve().parent.parent.parent.parent / ".env"),
        "env_file_encoding": "utf-8",
        "case_sensitive": True,
    }


@lru_cache()
def get_settings() -> Settings:
    """Get cached application settings."""
    return Settings()
