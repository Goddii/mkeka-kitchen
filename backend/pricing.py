"""Quote estimation — the single source of truth for catering prices."""
from catering_config import ADD_ONS, DEPOSIT_PERCENT, SERVICE_STYLES, ZONES


def _round_kes(value):
    """Round to the nearest 10 shillings, as quotes are usually presented."""
    return int(round(value / 10.0) * 10)


def estimate_quote(price_per_head, guests, service_style, add_on_keys, zone):
    """Return an itemised estimate. Inputs must already be validated.

    >>> estimate_quote(1000, 100, "buffet", [], "nairobi_central")["total"]
    103000
    """
    multiplier = SERVICE_STYLES[service_style]["multiplier"]
    food_per_head = _round_kes(price_per_head * multiplier)
    food_total = food_per_head * guests

    add_on_lines = []
    for key in add_on_keys:
        add_on = ADD_ONS[key]
        amount = add_on["price"] * guests if add_on["unit"] == "per_guest" else add_on["price"]
        add_on_lines.append({"key": key, "label": add_on["label"], "amount": amount})

    add_ons_total = sum(line["amount"] for line in add_on_lines)
    transport = ZONES[zone]["fee"]
    total = food_total + add_ons_total + transport
    deposit = _round_kes(total * DEPOSIT_PERCENT / 100)

    return {
        "guests": guests,
        "food_per_head": food_per_head,
        "food_total": food_total,
        "add_ons": add_on_lines,
        "add_ons_total": add_ons_total,
        "transport": transport,
        "total": total,
        "per_head": _round_kes(total / guests),
        "deposit_percent": DEPOSIT_PERCENT,
        "deposit": deposit,
    }
