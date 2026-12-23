"""Public catering routes: packages, estimates, availability, leads, gallery, testimonials."""
from datetime import date
from urllib.parse import quote

from flask import Blueprint, current_app, jsonify, request

from catering_config import (
    ADD_ONS,
    BOOKED_STATUSES,
    EVENT_TYPES,
    MAX_DAYS_AHEAD,
    MAX_EVENTS_PER_DAY,
    MAX_GUESTS,
    MIN_DAYS_AHEAD,
    SERVICE_STYLES,
    ZONES,
    public_config,
)
from extensions import limiter
from models import GalleryItem, Lead, Package, Testimonial, db
from pricing import estimate_quote
from validation import (
    ValidationError,
    clean_choice,
    clean_email,
    clean_future_date,
    clean_int,
    clean_phone,
    clean_text,
    normalize_phone,
    parse_iso_date,
)

catering_bp = Blueprint("catering", __name__)


# ------------------------------------------------------------------ helpers
def _error(err, status=400):
    return jsonify({"error": str(err)}), status


def booked_count(on_date):
    return Lead.query.filter(Lead.event_date == on_date, Lead.status.in_(BOOKED_STATUSES)).count()


def validate_quote(data):
    """Validate the pricing inputs shared by /quotes/estimate and /leads."""
    try:
        package_id = int(data.get("package_id"))
    except (TypeError, ValueError):
        raise ValidationError("Choose a package.") from None
    package = db.session.get(Package, package_id)
    if not package or not package.is_active:
        raise ValidationError("Choose a package.")

    guests = clean_int(data.get("guests"), "Guest count", max(1, package.min_guests or 1), MAX_GUESTS)
    style = clean_choice(data.get("service_style"), "Service style", SERVICE_STYLES)
    zone = clean_choice(data.get("zone"), "Area", ZONES)

    add_ons = data.get("add_ons") or []
    if not isinstance(add_ons, list) or any(key not in ADD_ONS for key in add_ons):
        raise ValidationError("Choose valid extras.")
    add_ons = list(dict.fromkeys(add_ons))  # de-duplicate, keep order

    return package, guests, style, add_ons, zone


def build_lead_whatsapp(lead):
    lines = [f"*Event quote request {lead.reference}*", f"Name: {lead.name}"]
    if lead.organisation:
        lines.append(f"Organisation: {lead.organisation}")
    lines += [
        f"Event: {EVENT_TYPES.get(lead.event_type, lead.event_type)}",
        f"Date: {lead.event_date.strftime('%A, %d %b %Y')}",
        f"Venue: {lead.venue}",
        f"Guests: {lead.guests}",
        f"Package: {lead.package.name} ({SERVICE_STYLES[lead.service_style]['label']})",
    ]
    if lead.add_ons:
        lines.append("Extras: " + ", ".join(ADD_ONS[key]["label"] for key in lead.add_ons))
    lines.append(f"Estimate: KES {lead.estimate_total:,.0f}")
    return "\n".join(lines)


def wa_link(message, phone=None):
    """Chat link that opens WhatsApp on the given number, or the business line."""
    target = normalize_phone(phone) or current_app.config["BUSINESS_WHATSAPP"]
    return f"https://wa.me/{target}?text={quote(message)}"


def _save_lead(lead):
    """Persist a lead and assign its human-friendly reference, e.g. MK-2026-0007."""
    db.session.add(lead)
    db.session.flush()
    lead.reference = f"MK-{date.today().year}-{lead.id:04d}"
    db.session.commit()
    return lead


# ------------------------------------------------------------------- routes
@catering_bp.get("/catering/config")
def catering_config():
    return jsonify({**public_config(), "business_whatsapp": current_app.config["BUSINESS_WHATSAPP"]})


@catering_bp.get("/packages")
def list_packages():
    packages = Package.query.filter_by(is_active=True).order_by(Package.sort_order, Package.id).all()
    return jsonify({"packages": [p.to_dict() for p in packages]})


@catering_bp.post("/quotes/estimate")
@limiter.limit("60 per minute")
def quote_estimate():
    try:
        package, guests, style, add_ons, zone = validate_quote(request.get_json(silent=True) or {})
    except ValidationError as err:
        return _error(err)
    return jsonify({"estimate": estimate_quote(package.price_per_head, guests, style, add_ons, zone)})


@catering_bp.get("/availability")
@limiter.limit("60 per minute")
def availability():
    try:
        on_date = parse_iso_date(request.args.get("date"))
    except ValidationError as err:
        return _error(err)
    booked = booked_count(on_date)
    return jsonify({"date": on_date.isoformat(), "available": booked < MAX_EVENTS_PER_DAY})


@catering_bp.post("/leads")
@limiter.limit("5 per minute; 30 per day")
def create_lead():
    data = request.get_json(silent=True) or {}
    try:
        package, guests, style, add_ons, zone = validate_quote(data)
        event_date = clean_future_date(data.get("event_date"), "Event date", MIN_DAYS_AHEAD, MAX_DAYS_AHEAD)
        lead = Lead(
            kind="event",
            name=clean_text(data.get("name"), "Name", 100, required=True),
            phone=clean_phone(data.get("phone")),
            email=clean_email(data.get("email")),
            organisation=clean_text(data.get("organisation"), "Organisation", 120),
            message=clean_text(data.get("message"), "Notes", 1000),
            event_type=clean_choice(data.get("event_type"), "Event type", EVENT_TYPES),
            event_date=event_date,
            venue=clean_text(data.get("venue"), "Venue", 200, required=True),
            zone=zone,
            guests=guests,
            service_style=style,
            package_id=package.id,
            add_ons=add_ons,
        )
    except ValidationError as err:
        return _error(err)

    # Check-then-insert: two simultaneous requests could both pass. Acceptable
    # because leads start as "new"; only booked statuses count against the limit.
    if booked_count(event_date) >= MAX_EVENTS_PER_DAY:
        return _error("That date is fully booked. Please choose another date or call us.", 409)

    estimate = estimate_quote(package.price_per_head, guests, style, add_ons, zone)
    lead.estimate = estimate
    lead.estimate_total = estimate["total"]
    lead.package = package
    _save_lead(lead)

    return jsonify({"lead": lead.to_dict(), "whatsapp_url": wa_link(build_lead_whatsapp(lead), lead.phone)}), 201


@catering_bp.post("/contact")
@limiter.limit("5 per minute; 20 per day")
def contact():
    data = request.get_json(silent=True) or {}
    try:
        lead = Lead(
            kind="general",
            name=clean_text(data.get("name"), "Name", 100, required=True),
            phone=clean_phone(data.get("phone")),
            email=clean_email(data.get("email")),
            message=clean_text(data.get("message"), "Message", 1000, required=True),
        )
    except ValidationError as err:
        return _error(err)
    _save_lead(lead)
    return jsonify({"reference": lead.reference}), 201


@catering_bp.get("/gallery")
def gallery():
    query = GalleryItem.query.filter_by(is_published=True)
    event_type = request.args.get("event_type")
    if event_type in EVENT_TYPES:
        query = query.filter_by(event_type=event_type)
    items = query.order_by(GalleryItem.sort_order, GalleryItem.id).all()
    return jsonify({"items": [item.to_dict() for item in items]})


@catering_bp.get("/testimonials")
def testimonials():
    items = (
        Testimonial.query.filter_by(is_published=True).order_by(Testimonial.sort_order, Testimonial.id).all()
    )
    return jsonify({"testimonials": [t.to_dict() for t in items]})
