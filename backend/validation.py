"""Shared input validation helpers for API boundaries."""
import re
from datetime import date, datetime

# Kenyan mobile numbers: 0712..., +254712..., 254712..., 712...
PHONE_RAW = re.compile(r"^(\+?254|0)?[71]\d{8}$")
PHONE_NORMALIZED = re.compile(r"^254[71]\d{8}$")
EMAIL = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")


class ValidationError(ValueError):
    """Raised when request data fails validation. The message is user-facing."""


def normalize_phone(raw):
    """Return a normalized 2547... style string, or None if invalid."""
    p = (raw or "").strip().replace(" ", "").replace("-", "")
    if not PHONE_RAW.match(p):
        return None
    if p.startswith("+"):
        p = p[1:]
    if p.startswith("0"):
        p = "254" + p[1:]
    if len(p) == 9:  # bare 712345678
        p = "254" + p
    return p if PHONE_NORMALIZED.match(p) else None


def clean_text(value, field, max_len, required=False):
    """Strip a string field, enforce a length limit, and optionally require it."""
    text = (value or "").strip() if isinstance(value, str) else ""
    if required and not text:
        raise ValidationError(f"{field} is required.")
    if len(text) > max_len:
        raise ValidationError(f"{field} must be at most {max_len} characters.")
    return text or None


def clean_int(value, field, minimum, maximum):
    try:
        number = int(value)
    except (TypeError, ValueError):
        raise ValidationError(f"{field} must be a whole number.") from None
    if number < minimum or number > maximum:
        raise ValidationError(f"{field} must be between {minimum:,} and {maximum:,}.")
    return number


def clean_phone(value, field="Phone number"):
    phone = normalize_phone(value)
    if not phone:
        raise ValidationError(f"{field} must be a valid Kenyan number (e.g. 0712 345 678).")
    return phone


def clean_email(value):
    email = clean_text(value, "Email", 120)
    if email and not EMAIL.match(email):
        raise ValidationError("Enter a valid email address.")
    return email.lower() if email else None


def clean_choice(value, field, allowed):
    if value not in allowed:
        raise ValidationError(f"Choose a valid {field.lower()}.")
    return value


def parse_iso_date(value, field="Date"):
    try:
        return datetime.strptime((value or "").strip(), "%Y-%m-%d").date()
    except (AttributeError, ValueError):
        raise ValidationError(f"{field} must be a date in YYYY-MM-DD format.") from None


def clean_future_date(value, field, min_days_ahead, max_days_ahead, today=None):
    """Parse a date and require it to fall within [today+min, today+max]."""
    parsed = parse_iso_date(value, field)
    today = today or date.today()
    delta = (parsed - today).days
    if delta < min_days_ahead:
        raise ValidationError(f"{field} must be at least {min_days_ahead} days from today.")
    if delta > max_days_ahead:
        raise ValidationError(f"{field} is too far ahead. Please call us for bookings over a year out.")
    return parsed
