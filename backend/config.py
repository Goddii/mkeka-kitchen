"""Mkeka Kitchen — Flask configuration."""
import os
from datetime import timedelta

from dotenv import load_dotenv

BASE_DIR = os.path.abspath(os.path.dirname(__file__))
load_dotenv(os.path.join(BASE_DIR, ".env"))


class Config:
    SECRET_KEY = os.getenv("SECRET_KEY", "mkeka-dev-secret-change-me")

    # SQLite for development, override with DATABASE_URL for PostgreSQL in production.
    # Empty DATABASE_URL in .env falls back to SQLite for local development.
    SQLALCHEMY_DATABASE_URI = os.getenv("DATABASE_URL") or f"sqlite:///{os.path.join(BASE_DIR, 'mkeka.db')}"
    SQLALCHEMY_TRACK_MODIFICATIONS = False

    JWT_SECRET_KEY = os.getenv("JWT_SECRET_KEY", SECRET_KEY)
    JWT_ACCESS_TOKEN_EXPIRES = timedelta(days=int(os.getenv("JWT_EXPIRES_DAYS", "7")))

    # Business WhatsApp number in international format without "+" (e.g. 254712345678)
    BUSINESS_WHATSAPP = os.getenv("BUSINESS_WHATSAPP", "254700000000")

    # Flat delivery fee in KES (shown and charged server-side)
    DELIVERY_FEE = float(os.getenv("DELIVERY_FEE", "200"))
