"""Admin routes — every endpoint requires an admin JWT.

Protects: dashboard stats, dish CRUD, order management, demo reseed.
"""
from functools import wraps

from flask import Blueprint, jsonify, request
from flask_jwt_extended import get_jwt_identity, jwt_required

from models import Dish, Order, User, db
from seed_data import DISHE

admin_bp = Blueprint("admin", __name__)


def admin_required(fn):
    @wraps(fn)
    @jwt_required()
    def wrapper(*args, **kwargs):
        identity = get_jwt_identity()
        try:
            user = db.session.get(User, int(identity))
        except (TypeError, ValueError):
            user = None
        if not user or not user.is_admin:
            return jsonify({"error": "Admin access required."}), 403
        return fn(*args, **kwargs)

    return wrapper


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


# ------------------------------------------------------------------- reseed
@admin_bp.post("/seed")
@admin_required
def reseed():
    """Clear dishes and reseed the 10 Kenyan signature dishes + drinks."""
    Dish.query.delete()
    for data in DISHE.values():
        db.session.add(Dish(**data))
    db.session.commit()
    return jsonify({"ok": True, "seeded": len(DISHE)})
