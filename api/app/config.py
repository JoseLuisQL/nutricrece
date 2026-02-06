"""
Application configuration.
"""

from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    """Application settings."""

    # Database
    database_url: str = "postgresql+asyncpg://postgres:password@localhost:5432/nutricrece_db"

    # Redis
    redis_url: str = "redis://localhost:6379/0"

    # JWT
    jwt_secret_key: str = "your-secret-key-change-in-production"
    jwt_algorithm: str = "HS256"
    access_token_expire_minutes: int = 60
    refresh_token_expire_days: int = 7

    # Encryption (AES-256) - key must be 32 bytes
    encryption_key: str = "your-32-byte-encryption-key-here"

    # App
    debug: bool = True
    simulation_mode: bool = True

    # ML Model
    ml_model_path: str = "./assets/ml-models/anemia_detector_v1.onnx"
    ml_fallback_to_api: bool = True

    class Config:
        env_file = ".env"
        extra = "ignore"


settings = Settings()
