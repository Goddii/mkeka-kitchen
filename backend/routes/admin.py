"""Admin routes — every endpoint requires an admin JWT.

Protects: dashboard stats, dish CRUD, order management, demo reseed.
"""
from flask import Blueprint, current_app, jsonify, request

from cloudinary_upload import ALLOWED_TYPES, MAX_IMAGE_BYTES, UploadError, is_configured, upload_image
import secrets

from models import Dish, Driver, Order, User, db
from routes.guards import admin_required
from seed_data import DISHE
from demo_data import purge_demo_submissions
from seed_catering import seed_catering

admin_bp = Blueprint("admin", __name__)


def dish_from_payload(payload, dish=None):
    """Map JSON body to a Dish model (create or update)."""
    if dish is None:
        dish = Dish()
        db.session.add(dish)
    fields = [
        "rank", "name", "subtitle", "description", "ingredients", "price",
        "rating", "chef_name", "chef_bio", "chef_venue", "image_url",
        "accent_color", "category", "likes",
    ]
    for field in fields:
        if field in payload:
            value = payload[field]
            if field in ("rank", "likes"):
                try:
                    value = int(value)
                except (TypeError, ValueError):
                    value = 0
            elif field in ("price", "rating"):
                try:
                    value = float(value)
                except (TypeError, ValueError):
                    value = 0.0
            setattr(dish, field, value)
    if "is_available" in payload:
        # Coerce safely: bool("false") would wrongly be True.
        dish.is_available = str(payload["is_available"]).strip().lower() in ("1", "true", "yes", "on")
    return dish


# ---------------------------------------------------------------- dashboard
@admin_bp.get("/stats")
@admin_required
def stats():
    orders = Order.query.all()
    total = sum(o.total_amount for o in orders)
    by_status = {s: 0 for s in ("pending", "paid", "preparing", "delivered")}
    for o in orders:
        by_status[o.status] = by_status.get(o.status, 0) + 1
    return jsonify({
        "total_orders": len(orders),
        "revenue": round(total, 2),
        "by_status": by_status,
        "dishes_count": Dish.query.count(),
        "customers": User.query.count(),
    })


# ------------------------------------------------------------------- dishes
@admin_bp.get("/dishes")
@admin_required
def admin_list_dishes():
    dishes = Dish.query.order_by(Dish.rank.asc(), Dish.id.asc()).all()
    return jsonify({"dishes": [d.to_dict() for d in dishes]})


@admin_bp.post("/dishes")
@admin_required
def admin_create_dish():
    payload = request.get_json(silent=True) or {}
    if not payload.get("name"):
        return jsonify({"error": "Dish name is required."}), 400
    dish = dish_from_payload(payload)
    db.session.commit()
    return jsonify({"dish": dish.to_dict()}), 201


@admin_bp.put("/dishes/<int:dish_id>")
@admin_required
def admin_update_dish(dish_id):
    dish = db.session.get(Dish, dish_id)
    if not dish:
        return jsonify({"error": "Dish not found."}), 404
    dish_from_payload(request.get_json(silent=True) or {}, dish)
    db.session.commit()
    return jsonify({"dish": dish.to_dict()})


@admin_bp.delete("/dishes/<int:dish_id>")
@admin_required
def admin_delete_dish(dish_id):
    dish = db.session.get(Dish, dish_id)
    if not dish:
        return jsonify({"error": "Dish not found."}), 404
    db.session.delete(dish)
    db.session.commit()
    return jsonify({"ok": True})


# ------------------------------------------------------------------ uploads
@admin_bp.post("/uploads/image")
@admin_required
def admin_upload_image():
    """Upload a dish photo to Cloudinary (multipart form field: file)."""
    if not is_configured(current_app.config):
        return jsonify({"error": "Image uploads are not set up yet. Add the Cloudinary keys to backend/.env."}), 503
    upload = request.files.get("file")
    if not upload or not upload.filename:
        return jsonify({"error": "Choose an image file to upload."}), 400
    content_type = (upload.mimetype or "").lower()
    if content_type not in ALLOWED_TYPES:
        return jsonify({"error": "Use a JPG, PNG, WEBP or GIF image."}), 400
    file_bytes = upload.stream.read(MAX_IMAGE_BYTES + 1)
    if len(file_bytes) > MAX_IMAGE_BYTES:
        return jsonify({"error": "Image is too large. Use an image under 5 MB."}), 400
    try:
        result = upload_image(current_app.config, file_bytes, content_type)
    except UploadError as err:
        return jsonify({"error": str(err)}), 502
    return jsonify({"url": result["url"], "public_id": result.get("public_id")}), 201


# ------------------------------------------------------------------- orders
@admin_bp.get("/orders")
@admin_required
def admin_list_orders():
    query = Order.query
    status = request.args.get("status")
    date = request.args.get("date")
    if status:
        query = query.filter(Order.status == status)
    if date:
        query = query.filter(db.func.date(Order.created_at) == date)
    orders = query.order_by(Order.created_at.desc()).all()
    return jsonify({"orders": [o.to_dict() for o in orders]})


@admin_bp.put("/orders/<int:order_id>")
@admin_required
def admin_update_order(order_id):
    order = db.session.get(Order, order_id)
    if not order:
        return jsonify({"error": "Order not found."}), 404
    status = (request.get_json(silent=True) or {}).get("status")
    if status not in ("pending", "paid", "preparing", "delivered"):
        return jsonify({"error": "Invalid status."}), 400
    order.status = status
    db.session.commit()
    return jsonify({"order": order.to_dict()})


# ------------------------------------------------------------------- drivers
@admin_bp.get("/drivers")
@admin_required
def admin_list_drivers():
    drivers = Driver.query.order_by(Driver.created_at.desc()).all()
    return jsonify({"drivers": [d.to_dict(include_token=True) for d in drivers]})


@admin_bp.post("/drivers")
@admin_required
def admin_create_driver():
    payload = request.get_json(silent=True) or {}
    name = (payload.get("name") or "").strip()
    if not name:
        return jsonify({"error": "Driver name is required."}), 400
    driver = Driver(
        name=name,
        phone=(payload.get("phone") or "").strip() or None,
        vehicle=(payload.get("vehicle") or "").strip() or None,
        is_active=True,
        share_token=secrets.token_urlsafe(24),
    )
    db.session.add(driver)
    db.session.commit()
    return jsonify({"driver": driver.to_dict(include_token=True)}), 201


@admin_bp.put("/drivers/<int:driver_id>")
@admin_required
def admin_update_driver(driver_id):
    driver = db.session.get(Driver, driver_id)
    if not driver:
        return jsonify({"error": "Driver not found."}), 404
    payload = request.get_json(silent=True) or {}
    if "name" in payload:
        driver.name = (payload.get("name") or "").strip() or driver.name
    if "phone" in payload:
        driver.phone = (payload.get("phone") or "").strip() or None
    if "vehicle" in payload:
        driver.vehicle = (payload.get("vehicle") or "").strip() or None
    if "is_active" in payload:
        driver.is_active = str(payload.get("is_active")).strip().lower() in ("1", "true", "yes", "on")
    db.session.commit()
    return jsonify({"driver": driver.to_dict(include_token=True)})


@admin_bp.delete("/drivers/<int:driver_id>")
@admin_required
def admin_delete_driver(driver_id):
    driver = db.session.get(Driver, driver_id)
    if not driver:
        return jsonify({"error": "Driver not found."}), 404
    Order.query.filter_by(driver_id=driver_id).update({"driver_id": None})
    db.session.delete(driver)
    db.session.commit()
    return jsonify({"ok": True})


@admin_bp.post("/orders/<int:order_id>/assign-driver")
@admin_required
def admin_assign_driver(order_id):
    order = db.session.get(Order, order_id)
    if not order:
        return jsonify({"error": "Order not found."}), 404
    payload = request.get_json(silent=True) or {}
    driver_id = payload.get("driver_id")
    if driver_id is None or driver_id == "":
        order.driver_id = None
    else:
        try:
            driver_id = int(driver_id)
        except (TypeError, ValueError):
            return jsonify({"error": "Invalid driver."}), 400
        driver = db.session.get(Driver, driver_id)
        if not driver:
            return jsonify({"error": "Driver not found."}), 404
        order.driver_id = driver.id
    if "lat" in payload and "lng" in payload:
        try:
            order.delivery_lat = float(payload.get("lat"))
            order.delivery_lng = float(payload.get("lng"))
        except (TypeError, ValueError):
            return jsonify({"error": "Invalid delivery coordinates."}), 400
    db.session.commit()
    return jsonify({"order": order.to_dict()})


# ------------------------------------------------------------------- reseed
@admin_bp.post("/seed")
@admin_required
def reseed():
    """Demo mode only: reset dishes, packages, gallery and testimonials."""
    if not current_app.config.get("DEMO_MODE"):
        return jsonify({"error": "Resetting data is disabled outside demo mode."}), 403
    Dish.query.delete()
    for data in DISHE.values():
        db.session.add(Dish(**data))
    db.session.commit()
    seed_catering(reset=True)
    purge_demo_submissions(current_app.config, everything=True)
    return jsonify({"ok": True, "seeded": len(DISHE)})
