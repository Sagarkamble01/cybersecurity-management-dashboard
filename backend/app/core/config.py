import os
import secrets
from functools import lru_cache
from typing import Annotated, List

from pydantic import Field, field_validator
from pydantic_settings import BaseSettings, NoDecode, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        case_sensitive=True,
        extra="ignore",
    )

    APP_NAME: str = "AegisVault Security"
    ENVIRONMENT: str = "development"
    DEBUG: bool = False
    API_V1_PREFIX: str = "/api/v1"

    # Ephemeral fallback only for non-production local runs/tests when env is omitted.
    # Production requires explicit strong secrets via environment variables.
    JWT_SECRET_KEY: str = Field(default_factory=lambda: secrets.token_urlsafe(48))
    JWT_REFRESH_SECRET_KEY: str = Field(default_factory=lambda: secrets.token_urlsafe(48))
    JWT_ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 15
    REFRESH_TOKEN_EXPIRE_DAYS: int = 7

    COOKIE_SECURE: bool = True
    COOKIE_SAMESITE: str = "lax"
    REFRESH_COOKIE_NAME: str = "aegis_refresh_token"
    CSRF_COOKIE_NAME: str = "aegis_csrf_token"

    MAX_FAILED_LOGIN_ATTEMPTS: int = 5
    LOCKOUT_DURATION_MINUTES: int = 15

    CORS_ORIGINS: Annotated[List[str], NoDecode] = Field(
        default_factory=lambda: ["http://localhost:5173", "http://127.0.0.1:5173", "http://localhost:8080"]
    )

    DATABASE_URL: str = "sqlite+aiosqlite:///./aegisvault_dev.db"
    DATABASE_POOL_SIZE: int = 20
    DATABASE_MAX_OVERFLOW: int = 10

    REDIS_URL: str = "memory://"
    RATE_LIMIT_DEFAULT_PER_MINUTE: int = 120
    RATE_LIMIT_AUTH_PER_MINUTE: int = 5
    SSE_QUEUE_MAXSIZE: int = 100

    @field_validator("CORS_ORIGINS", mode="before")
    @classmethod
    def parse_cors_origins(cls, v: object) -> List[str]:
        if isinstance(v, str):
            origins = [origin.strip() for origin in v.split(",") if origin.strip()]
            return origins
        if isinstance(v, list):
            return [str(o).strip() for o in v if str(o).strip()]
        raise ValueError("Invalid CORS_ORIGINS configuration")

    @field_validator("CORS_ORIGINS")
    @classmethod
    def forbid_wildcard_origin(cls, origins: List[str]) -> List[str]:
        if "*" in origins:
            raise ValueError("Wildcard '*' CORS origin is forbidden")
        return origins

    def apply_vercel_defaults(self) -> None:
        if os.getenv("VERCEL") == "1":
            if self.DATABASE_URL == "sqlite+aiosqlite:///./aegisvault_dev.db":
                self.DATABASE_URL = "sqlite+aiosqlite:////tmp/aegisvault_dev.db"
            for env_host in (os.getenv("VERCEL_URL"), os.getenv("VERCEL_PROJECT_PRODUCTION_URL")):
                if env_host:
                    origin = f"https://{env_host}"
                    if origin not in self.CORS_ORIGINS:
                        self.CORS_ORIGINS.append(origin)

    def validate_production_settings(self) -> None:
        if self.ENVIRONMENT == "production":
            for name in ("JWT_SECRET_KEY", "JWT_REFRESH_SECRET_KEY"):
                val = getattr(self, name)
                if not val or "REPLACE_WITH" in val or len(val) < 32:
                    raise RuntimeError(f"{name} must be configured with a strong secret in production")


@lru_cache
def get_settings() -> Settings:
    settings = Settings()
    settings.apply_vercel_defaults()
    settings.validate_production_settings()
    return settings
