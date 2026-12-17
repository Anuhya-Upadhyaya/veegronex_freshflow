
from pathlib import Path

from pydantic_settings import BaseSettings, SettingsConfigDict


# Get the absolute path to the backend directory.
# This ensures that the correct .env file is loaded
# regardless of where the application is started.
BACKEND_DIR = Path(__file__).resolve().parents[2]


class Settings(BaseSettings):
    # Application settings
    APP_NAME: str = "Veegronex FreshFlow API"
    APP_VERSION: str = "1.0.0"
    DEBUG: bool = False

    # Database configuration
    DATABASE_URL: str

    # Authentication and JWT configuration
    JWT_SECRET_KEY: str
    JWT_ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60

    # Email / SMTP configuration
    SMTP_HOST: str | None = None
    SMTP_PORT: int = 587
    SMTP_USERNAME: str | None = None
    SMTP_PASSWORD: str | None = None
    SMTP_FROM_EMAIL: str | None = None
    SMTP_USE_TLS: bool = True

    # Pydantic settings configuration
    model_config = SettingsConfigDict(
        env_file=BACKEND_DIR / ".env",
        env_file_encoding="utf-8",
        case_sensitive=True,
        extra="ignore",
    )


# Create the application settings instance
settings = Settings()
