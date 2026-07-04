"""
Application configuration settings.
Loads environment variables and provides typed settings for the entire app.
"""

from pydantic_settings import BaseSettings
from typing import Optional
import os

# Find .env file — check multiple locations
_BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
_ENV_PATHS = [
    os.path.join(_BASE_DIR, ".env"),                          # backend/ai_sales_crm/.env
    os.path.join(os.path.dirname(_BASE_DIR), ".env"),         # backend/.env
    os.path.join(os.path.dirname(os.path.dirname(_BASE_DIR)), ".env"),  # root .env
]
_ENV_FILE = next((p for p in _ENV_PATHS if os.path.exists(p)), ".env")


class Settings(BaseSettings):
    # App
    APP_NAME: str = "AI Sales CRM"
    APP_VERSION: str = "1.0.0"
    DEBUG: bool = False
    ENVIRONMENT: str = "production"

    # Database
    DATABASE_URL: str

    # JWT
    SECRET_KEY: str
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60
    REFRESH_TOKEN_EXPIRE_DAYS: int = 7

    # Google OAuth (optional)
    GOOGLE_CLIENT_ID: Optional[str] = None
    GOOGLE_CLIENT_SECRET: Optional[str] = None
    GOOGLE_REDIRECT_URI: Optional[str] = None

    # OpenAI
    OPENAI_API_KEY: str
    OPENAI_MODEL: str = "gpt-4.1-mini"

    # Serper
    SERPER_API_KEY: Optional[str] = None

    # Email
    RESEND_API_KEY: Optional[str] = None
    SMTP_HOST: Optional[str] = None
    SMTP_PORT: int = 587
    SMTP_USER: Optional[str] = None
    SMTP_PASSWORD: Optional[str] = None
    FROM_EMAIL: str = "noreply@aisalescrm.com"

    # Frontend
    FRONTEND_URL: str = "http://localhost:3000"

    # Uploads
    MAX_UPLOAD_SIZE_MB: int = 10

    model_config = {
        "env_file": _ENV_FILE,
        "env_file_encoding": "utf-8",
        "case_sensitive": True,
        "extra": "ignore",
    }


settings = Settings()
print(f"[Settings] Loaded .env from: {_ENV_FILE}")