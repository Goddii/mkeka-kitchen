"""Mkeka Kitchen — Flask configuration."""
import os
from datetime import timedelta

from dotenv import load_dotenv

BASE_DIR = os.path.abspath(os.path.dirname(__file__))
load_dotenv(os.path.join(BASE_DIR, ".env"))

DEV_SECRET = "mkeka-dev-secret-change-me"
MIN_SECRET_LENGTH = 32


def env_bool(name, default=False):
    value = os.getenv(name)
    if value is None or value.strip() == "":
        return default
    return value.strip().lower() in ("1", "true", "yes", "on")


def env_list(name, default=""):
    return [item.strip() for item in os.getenv(name, default).split(",") if item.strip()]


def normalize_db_url(url):
    """Force the psycopg 3 driver for Render/Neon PostgreSQL URLs."""
    if not url:
        return url
    for prefix in ("postgres://", "postgresql://", "postgresql+psycopg2://"):
        if url.startswith(prefix):
            return "postgresql+psycopg://" + url[len(prefix):]
    return url


class Config:
    # development | production | testing
    APP_ENV = os.getenv("APP_ENV", "development").strip().lower()
    IS_PRODUCTION = APP_ENV == "production"

    SECRET_KEY = os.getenv("SECRET_KEY") or DEV_SECRET
    JWT_SECRET_KEY = os.getenv("JWT_SECRET_KEY") or SECRET_KEY
    JWT_ACCESS_TOKEN_EXPIRES = timedelta(days=int(os.getenv("JWT_EXPIRES_DAYS", "7")))

    # SQLite for development, override with DATABASE_URL for PostgreSQL in production.
    SQLALCHEMY_DATABASE_URI = normalize_db_url(os.getenv("DATABASE_URL")) or (
        f"sqlite:///{os.path.join(BASE_DIR, 'mkeka.db')}"
    )
    SQLALCHEMY_TRACK_MODIFICATIONS = False
    SQLALCHEMY_ENGINE_OPTIONS = {"pool_pre_ping": True}

    # Public demo: seeds the demo admin and enables the "reset demo data" endpoint.
    DEMO_MODE = env_bool("DEMO_MODE", default=not IS_PRODUCTION)
    # In demo mode, visitor submissions (leads, orders) are deleted after this many hours.
    DEMO_RETENTION_HOURS = int(os.getenv("DEMO_RETENTION_HOURS", "24"))

    # Optional real admin account, created on first run when set.
    ADMIN_PHONE = os.getenv("ADMIN_PHONE", "")
    ADMIN_PASSWORD = os.getenv("ADMIN_PASSWORD", "")

    # Comma-separated list of allowed frontend origins ("*" only in development).
    CORS_ORIGINS = env_list("CORS_ORIGINS", "*" if not IS_PRODUCTION else "")

    # Flask-Limiter. Use redis:// in multi-instance deployments.
    RATELIMIT_STORAGE_URI = os.getenv("RATELIMIT_STORAGE_URI", "memory://")
    RATELIMIT_ENABLED = True
    RATELIMIT_HEADERS_ENABLED = True

    # Business WhatsApp number in international format without "+" (e.g. 254712345678)
    BUSINESS_WHATSAPP = os.getenv("BUSINESS_WHATSAPP", "254700000000")

    # Flat delivery fee in KES (shown and charged server-side)
    DELIVERY_FEE = float(os.getenv("DELIVERY_FEE", "200"))

    # Cloudinary: stores dish photos uploaded from the admin panel.
    # Uploads are off until all three keys are set.
    CLOUDINARY_CLOUD_NAME = os.getenv("CLOUDINARY_CLOUD_NAME", "")
    CLOUDINARY_API_KEY = os.getenv("CLOUDINARY_API_KEY", "")
    CLOUDINARY_API_SECRET = os.getenv("CLOUDINARY_API_SECRET", "")
    CLOUDINARY_FOLDER = os.getenv("CLOUDINARY_FOLDER", "mkeka/dishes")


class TestingConfig(Config):
    APP_ENV = "testing"
    IS_PRODUCTION = False
    TESTING = True
    SQLALCHEMY_DATABASE_URI = "sqlite:///:memory:"
    SQLALCHEMY_ENGINE_OPTIONS = {}
    SECRET_KEY = "test-secret-key-that-is-long-enough-123456"
    JWT_SECRET_KEY = SECRET_KEY
    DEMO_MODE = True
    RATELIMIT_ENABLED = False
    CORS_ORIGINS = ["*"]


def validate_config(config):
    """Fail fast on unsafe production settings instead of running insecurely."""
    if not config.get("IS_PRODUCTION"):
        return
    problems = []
    for key in ("SECRET_KEY", "JWT_SECRET_KEY"):
        value = config.get(key) or ""
        if value == DEV_SECRET or len(value) < MIN_SECRET_LENGTH:
            problems.append(f"{key} must be set to a random string of at least {MIN_SECRET_LENGTH} characters")
    if config.get("SQLALCHEMY_DATABASE_URI", "").startswith("sqlite"):
        problems.append("DATABASE_URL must point to PostgreSQL in production")
    if not config.get("CORS_ORIGINS") or "*" in config.get("CORS_ORIGINS"):
        problems.append("CORS_ORIGINS must list the deployed frontend origin(s)")
    if problems:
        raise RuntimeError("Unsafe production configuration:\n  - " + "\n  - ".join(problems))
