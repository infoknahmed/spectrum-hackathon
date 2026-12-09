"""Application configuration using Pydantic Settings."""

from pydantic_settings import BaseSettings
from pydantic import Field


class Settings(BaseSettings):
    """Load configuration from environment variables."""

    # Database
    DATABASE_URL: str = Field(..., env="DATABASE_URL")

    # JWT
    JWT_SECRET: str = Field(..., env="JWT_SECRET")
    JWT_ALGORITHM: str = Field("HS256", env="JWT_ALGORITHM")
    ACCESS_TOKEN_EXPIRE_MINUTES: int = Field(15, env="ACCESS_TOKEN_EXPIRE_MINUTES")

    # CORS origins - comma-separated list
    ALLOWED_ORIGINS: str = Field(
        default="http://localhost:3000,https://app.freebuff.com",
        env="ALLOWED_ORIGINS",
    )

    # App
    ENVIRONMENT: str = Field("development", env="ENVIRONMENT")

    class Config:
        """Pydantic Settings config."""

        env_file = ".env"
        extra = "ignore"


settings = Settings()  # type: ignore[assignment]


# Convenience constants
def get_jwt_algorithm() -> str:
    """Return the JWT algorithm from settings."""
    return settings.JWT_ALGORITHM


def get_access_token_expire_minutes() -> int:
    """Return the access token expiry in minutes."""
    return settings.ACCESS_TOKEN_EXPIRE_MINUTES


def get_database_url() -> str:
    """Return the database URL."""
    return settings.DATABASE_URL


def get_jwt_secret() -> str:
    """Return the JWT secret key."""
    return settings.JWT_SECRET


# Export for FastAPI Depends
get_db_url = get_database_url
get_jwt_secret_func = get_jwt_secret
get_jwt_alg = get_jwt_algorithm
get_token_expire_min = get_access_token_expire_minutes