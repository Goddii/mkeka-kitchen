from datetime import date, timedelta

import pytest

from config import TestingConfig, validate_config
from pricing import estimate_quote
from validation import ValidationError, clean_future_date, clean_int, clean_text, normalize_phone


def test_estimate_itemises_food_add_ons_transport_and_deposit():
    result = estimate_quote(1450, 150, "buffet", ["staff", "cake"], "nairobi_outer")

    assert result["food_total"] == 1450 * 150
    assert result["add_ons_total"] == 90 * 150 + 6500
    assert result["transport"] == 5000
    assert result["total"] == 217500 + 13500 + 6500 + 5000
    assert result["deposit"] == result["total"] // 2


def test_estimate_applies_service_style_multiplier_and_rounds_to_ten():
    result = estimate_quote(1450, 100, "plated", [], "nairobi_central")

    assert result["food_per_head"] == 1670  # 1450 * 1.15 = 1667.5 -> 1670


@pytest.mark.parametrize("raw", ["0712345678", "+254712345678", "254 712 345 678", "712345678", "0112345678"])
def test_normalize_phone_accepts_kenyan_formats(raw):
    assert normalize_phone(raw) in ("254712345678", "254112345678")


@pytest.mark.parametrize("raw", ["", "12345", "0812345678", "+1 555 1234567", None])
def test_normalize_phone_rejects_invalid(raw):
    assert normalize_phone(raw) is None


def test_clean_text_enforces_required_and_length():
    with pytest.raises(ValidationError):
        clean_text("  ", "Name", 10, required=True)
    with pytest.raises(ValidationError):
        clean_text("x" * 11, "Name", 10)
    assert clean_text("  ok  ", "Name", 10) == "ok"


def test_clean_int_bounds():
    assert clean_int("50", "Guests", 50, 100) == 50
    with pytest.raises(ValidationError):
        clean_int(49, "Guests", 50, 100)
    with pytest.raises(ValidationError):
        clean_int("many", "Guests", 50, 100)


def test_clean_future_date_window():
    today = date(2026, 1, 1)
    assert clean_future_date("2026-01-10", "Date", 3, 365, today=today) == date(2026, 1, 10)
    with pytest.raises(ValidationError):
        clean_future_date("2026-01-02", "Date", 3, 365, today=today)
    with pytest.raises(ValidationError):
        clean_future_date((today + timedelta(days=400)).isoformat(), "Date", 3, 365, today=today)
    with pytest.raises(ValidationError):
        clean_future_date("not-a-date", "Date", 3, 365, today=today)


def test_validate_config_rejects_unsafe_production():
    unsafe = {"IS_PRODUCTION": True, "SECRET_KEY": "short", "JWT_SECRET_KEY": "short",
              "SQLALCHEMY_DATABASE_URI": "sqlite:///x.db", "CORS_ORIGINS": ["*"]}
    with pytest.raises(RuntimeError) as err:
        validate_config(unsafe)
    assert "SECRET_KEY" in str(err.value) and "DATABASE_URL" in str(err.value) and "CORS" in str(err.value)


def test_validate_config_accepts_safe_production():
    safe = {"IS_PRODUCTION": True, "SECRET_KEY": "s" * 40, "JWT_SECRET_KEY": "j" * 40,
            "SQLALCHEMY_DATABASE_URI": "postgresql+psycopg2://u:p@h/db", "CORS_ORIGINS": ["https://mkeka.app"]}
    validate_config(safe)
    validate_config({k: getattr(TestingConfig, k) for k in dir(TestingConfig) if k.isupper()})
