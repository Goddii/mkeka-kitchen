"""Admin catering routes: leads pipeline, events calendar, packages, gallery, testimonials."""
from datetime import date, timedelta

from flask import Blueprint, jsonify, request

from catering_config import BOOKED_STATUSES, EVENT_TYPES, LEAD_STATUSES
from models import GalleryItem, Lead, Package, Testimonial, db
from routes.guards import admin_required
from validation import ValidationError, clean_text

admin_catering_bp = Blueprint("admin_catering", __name__)

MAX_LIST_RESULTS = 500
PIPELINE_STATUSES = ("quoted", "deposit_paid", "confirmed")
UPCOMING_WINDOW_DAYS = 30


def _error(message, status=400):
    return jsonify({"error": message}), status


# Field coercion for the simple CRUD resources: name -> (type, max_len)
FIELD_TYPES = {
    Package: {
        "slug": (str, 60), "name": (str, 80), "tagline": (str, 160), "description": (str, 2000),
        "price_per_head": (float, None), "min_guests": (int, None), "menu_items": (list, None),
        "inclusions": (list, None), "image_url": (str, 500), "is_featured": (bool, None),
        "is_active": (bool, None), "sort_order": (int, None),
    },
    GalleryItem: {
        "image_url": (str, 500), "caption": (str, 200), "event_type": (str, 30),
        "sort_order": (int, None), "is_published": (bool, None),
    },
    Testimonial: {
        "quote": (str, 1000), "name": (str, 100), "organisation": (str, 120), "event_type": (str, 30),
        "rating": (int, None), "is_sample": (bool, None), "is_published": (bool, None), "sort_order": (int, None),
    },
}
REQUIRED_FIELDS = {Package: ("slug", "name", "price_per_head"), GalleryItem: ("image_url",), Testimonial: ("quote", "name")}


def _coerce(field, kind, max_len, value):
    if kind is bool:
        return str(value).strip().lower() in ("1", "true", "yes", "on")
    if kind is list:
        if not isinstance(value, list):
            raise ValidationError(f"{field} must be a list.")
        return [str(item).strip()[:120] for item in value if str(item).strip()][:30]
    if kind in (int, float):
        try:
            number = kind(value)
        except (TypeError, ValueError):
            raise ValidationError(f"{field} must be a number.") from None
        if number < 0:
            raise ValidationError(f"{field} cannot be negative.")
        return number
    return clean_text(value, field, max_len)


def apply_payload(model, payload, instance=None):
    """Build a new instance (or update one) from a JSON payload. Returns the instance."""
    fields = FIELD_TYPES[model]
    values = {
        field: _coerce(field, kind, max_len, payload[field])
        for field, (kind, max_len) in fields.items()
        if field in payload
    }
    # On create every required field must be present; on update, a required field
    # that is sent must not be blanked out.
    required = REQUIRED_FIELDS[model]
    check = required if instance is None else [f for f in required if f in payload]
    missing = [f for f in check if values.get(f) in (None, "")]
    if missing:
        raise ValidationError(f"Missing required field(s): {', '.join(missing)}.")
    if model is Package and "min_guests" in values and values["min_guests"] < 1:
        raise ValidationError("Minimum guests must be at least 1.")
    if instance is None:
        instance = model()
        db.session.add(instance)
    if "event_type" in values and values["event_type"] and values["event_type"] not in EVENT_TYPES:
        raise ValidationError("Unknown event type.")
    if model is Testimonial and "rating" in values and not 1 <= values["rating"] <= 5:
        raise ValidationError("Rating must be between 1 and 5.")
    for field, value in values.items():
        setattr(instance, field, value)
    return instance


def register_crud(model, path, collection_key):
    """Register list/create/update/delete admin endpoints for a simple model."""

    def list_items():
        items = model.query.order_by(model.sort_order, model.id).limit(MAX_LIST_RESULTS).all()
        return jsonify({collection_key: [item.to_dict() for item in items]})

    def create_item():
        try:
            item = apply_payload(model, request.get_json(silent=True) or {})
            db.session.commit()
        except ValidationError as err:
            db.session.rollback()
            return _error(str(err))
        return jsonify({"item": item.to_dict()}), 201

    def update_item(item_id):
        item = db.session.get(model, item_id)
        if not item:
            return _error("Not found.", 404)
        try:
            apply_payload(model, request.get_json(silent=True) or {}, item)
            db.session.commit()
        except ValidationError as err:
            db.session.rollback()
            return _error(str(err))
        return jsonify({"item": item.to_dict()})

    def delete_item(item_id):
        item = db.session.get(model, item_id)
        if not item:
            return _error("Not found.", 404)
        if model is Package and Lead.query.filter_by(package_id=item.id).first():
            item.is_active = False  # keep history intact for leads that reference it
        else:
            db.session.delete(item)
        db.session.commit()
        return jsonify({"ok": True})

    name = collection_key
    admin_catering_bp.add_url_rule(path, f"{name}_list", admin_required(list_items), methods=["GET"])
    admin_catering_bp.add_url_rule(path, f"{name}_create", admin_required(create_item), methods=["POST"])
    admin_catering_bp.add_url_rule(f"{path}/<int:item_id>", f"{name}_update", admin_required(update_item), methods=["PUT"])
    admin_catering_bp.add_url_rule(f"{path}/<int:item_id>", f"{name}_delete", admin_required(delete_item), methods=["DELETE"])


register_crud(Package, "/packages", "packages")
register_crud(GalleryItem, "/gallery", "gallery")
register_crud(Testimonial, "/testimonials", "testimonials")


# -------------------------------------------------------------------- leads
@admin_catering_bp.get("/leads")
@admin_required
def list_leads():
    query = Lead.query
    status = request.args.get("status")
    kind = request.args.get("kind")
    if status in LEAD_STATUSES:
        query = query.filter(Lead.status == status)
    if kind in ("event", "general"):
        query = query.filter(Lead.kind == kind)
    leads = query.order_by(Lead.created_at.desc()).limit(MAX_LIST_RESULTS).all()
    return jsonify({"leads": [lead.to_dict() for lead in leads], "statuses": list(LEAD_STATUSES)})


@admin_catering_bp.get("/leads/<int:lead_id>")
@admin_required
def get_lead(lead_id):
    lead = db.session.get(Lead, lead_id)
    if not lead:
        return _error("Lead not found.", 404)
    return jsonify({"lead": lead.to_dict()})


@admin_catering_bp.put("/leads/<int:lead_id>")
@admin_required
def update_lead(lead_id):
    lead = db.session.get(Lead, lead_id)
    if not lead:
        return _error("Lead not found.", 404)
    data = request.get_json(silent=True) or {}
    if "status" in data:
        if data["status"] not in LEAD_STATUSES:
            return _error("Invalid status.")
        lead.status = data["status"]
    if "admin_notes" in data:
        try:
            lead.admin_notes = clean_text(data["admin_notes"], "Notes", 4000)
        except ValidationError as err:
            return _error(str(err))
    db.session.commit()
    return jsonify({"lead": lead.to_dict()})


@admin_catering_bp.get("/events")
@admin_required
def events_calendar():
    """GET /api/admin/events?month=YYYY-MM — event leads dated in that month (excluding lost)."""
    try:
        year, month = (int(part) for part in (request.args.get("month") or "").split("-"))
        start = date(year, month, 1)
    except (TypeError, ValueError):
        start = date.today().replace(day=1)
    end = (start + timedelta(days=32)).replace(day=1)
    leads = (
        Lead.query.filter(Lead.event_date >= start, Lead.event_date < end, Lead.status != "lost")
        .order_by(Lead.event_date, Lead.id)
        .all()
    )
    return jsonify({"month": start.strftime("%Y-%m"), "events": [lead.to_dict() for lead in leads]})


@admin_catering_bp.get("/catering-stats")
@admin_required
def catering_stats():
    by_status = dict(
        db.session.query(Lead.status, db.func.count(Lead.id)).filter(Lead.kind == "event").group_by(Lead.status).all()
    )
    pipeline_value = (
        db.session.query(db.func.coalesce(db.func.sum(Lead.estimate_total), 0))
        .filter(Lead.status.in_(PIPELINE_STATUSES))
        .scalar()
    )
    today = date.today()
    upcoming = Lead.query.filter(
        Lead.status.in_(BOOKED_STATUSES),
        Lead.event_date >= today,
        Lead.event_date <= today + timedelta(days=UPCOMING_WINDOW_DAYS),
    ).count()
    messages = Lead.query.filter_by(kind="general", status="new").count()
    return jsonify({
        "leads_by_status": {status: by_status.get(status, 0) for status in LEAD_STATUSES},
        "pipeline_value": float(pipeline_value or 0),
        "upcoming_events": upcoming,
        "new_messages": messages,
    })
