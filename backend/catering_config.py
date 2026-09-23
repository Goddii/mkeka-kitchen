"""Catering business rules: event types, service styles, add-ons, zones.

Kept as code-level configuration (not DB tables) because they change rarely
and every value is served to the frontend through GET /api/catering/config.
"""

EVENT_TYPES = {
    "wedding": "Wedding & Ruracio",
    "corporate": "Corporate & Conference",
    "party": "Private Party & Graduation",
    "memorial": "Memorial & Church Event",
    "meal_plan": "Office Meal Plan",
}

# Multiplier applied to the package price per head.
SERVICE_STYLES = {
    "buffet": {"label": "Buffet", "multiplier": 1.0},
    "plated": {"label": "Plated & served", "multiplier": 1.15},
    "cocktail": {"label": "Cocktail & canapés", "multiplier": 0.9},
    "packed": {"label": "Packed meals", "multiplier": 0.95},
}

# unit: "per_guest" is multiplied by guest count, "flat" is charged once.
ADD_ONS = {
    "staff": {"label": "Uniformed serving staff", "unit": "per_guest", "price": 90},
    "tent": {"label": "Tent, tables & chairs", "unit": "per_guest", "price": 250},
    "drinks": {"label": "Sodas, juice & water", "unit": "per_guest", "price": 120},
    "tea": {"label": "Tea & snacks break", "unit": "per_guest", "price": 180},
    "decor": {"label": "Table décor & linen", "unit": "flat", "price": 15000},
    "cake": {"label": "Celebration cake", "unit": "flat", "price": 6500},
}

# Transport and setup charge by delivery zone (KES, flat).
ZONES = {
    "nairobi_central": {"label": "Nairobi CBD, Westlands, Kilimani", "fee": 3000},
    "nairobi_outer": {"label": "Other Nairobi estates", "fee": 5000},
    "metro": {"label": "Kiambu, Machakos, Kajiado", "fee": 8000},
    "upcountry": {"label": "Further afield (estimate)", "fee": 15000},
}

DEPOSIT_PERCENT = 50
MAX_GUESTS = 2000
MAX_EVENTS_PER_DAY = 2
MIN_DAYS_AHEAD = 3
MAX_DAYS_AHEAD = 365

LEAD_STATUSES = ("new", "contacted", "quoted", "deposit_paid", "confirmed", "completed", "lost")
# Statuses that hold a date on the calendar.
BOOKED_STATUSES = ("deposit_paid", "confirmed")


def public_config():
    """Serializable snapshot of the rules for the quote builder."""
    return {
        "event_types": [{"key": k, "label": v} for k, v in EVENT_TYPES.items()],
        "service_styles": [
            {"key": k, "label": v["label"], "multiplier": v["multiplier"]} for k, v in SERVICE_STYLES.items()
        ],
        "add_ons": [{"key": k, **v} for k, v in ADD_ONS.items()],
        "zones": [{"key": k, **v} for k, v in ZONES.items()],
        "deposit_percent": DEPOSIT_PERCENT,
        "max_guests": MAX_GUESTS,
        "min_days_ahead": MIN_DAYS_AHEAD,
        "max_days_ahead": MAX_DAYS_AHEAD,
    }
