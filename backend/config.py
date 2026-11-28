"""Configuration settings for the PatientLink AI backend."""

import os
from pathlib import Path


BASE_DIR = Path(__file__).resolve().parent


class Config:
    """Application configuration driven by environment variables with safe demo defaults."""

    SECRET_KEY = os.environ.get("SECRET_KEY", "patientlink-academic-prototype-dev-key")
    HMAC_SECRET_KEY = os.environ.get("HMAC_SECRET_KEY", "patientlink-academic-demo-salt-2026")
    DATABASE_PATH = os.environ.get(
        "DATABASE_PATH", str(BASE_DIR / "database" / "patientlink.db")
    )
    CORS_ORIGIN = os.environ.get("CORS_ORIGIN", "http://localhost:5173")
    PORT = int(os.environ.get("PORT", "5000"))
    SUPERVISOR_DEMO_PIN = os.environ.get("SUPERVISOR_DEMO_PIN", "1234")
    MODEL_DIR = str(BASE_DIR / "models" / "trained")
    ARTIFACT_DIR = str(BASE_DIR / "models" / "artifacts")
    MAX_UPLOAD_BYTES = 2 * 1024 * 1024  # 2 MB cap for synthetic CSV uploads
    RANDOM_SEED = 42
