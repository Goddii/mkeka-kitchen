"""Order routes: create (guest or auth), history, detail, payment, WhatsApp."""
import json
from datetime import datetime

from flask import Blueprint, current_app, jsonify, request
from flask_jwt_extended import get_jwt_identity, jwt_required
from urllib.parse import quote

from models import Dish, Order, User, db

orders_bp = Blueprint("orders", __name__)


def current_user():
    identity = get_jwt_identity()
    if not identity:
        return None
    try:
        return db.session.get(User, int(identity))
    except (TypeError, ValueError):
        return None


def can_access_order(order, phone=None):
    """Owner/admin via JWT, or a guest who knows the order's registered phone."""
    user = current_user()
    if user and (user.id == order.user_id or user.is_admin):
        return True
    return bool(phone and order.guest_phone and phone.strip() == order.guest_phone)


def parse_date(value):
    if not value:
        return None
    for fmt in ("%Y-%m-%dT%H:%M:%S", "%Y-%m-%d"):
        try:
            return datetime.strptime(value, fmt)
        except ValueError:
            continue
    return None


def build_whatsapp_message(order):
    """Structured WhatsApp order summary (WhatsApp markdown: *bold*)."""
    lines = [f"*Mkeka Kitchen Order #{order.id}*"]
    lines.append(f"Customer: {order.guest_name or 'Guest'}")
    lines.append(f"Phone: {order.guest_phone or '—'}")
    lines.append("Items:")
    for i, item in enumerate(order.items_list(), 1):
        line_total = item["price"] * item["qty"]
        lines.append(f"{i}. {item['name']} x{item['qty']} — KES {line_total:,.0f}")
    lines.append(f"Total: KES {order.total_amount:,.0f}")
    lines.append(f"Delivery: {order.delivery_address or '—'}")
    if order.delivery_date:
        lines.append(f"Date: {order.delivery_date.strftime('%A, %d %b %Y')}")
    if order.special_notes:
        lines.append(f"Notes: {order.special_notes}")
    return "\n".join(lines)


@orders_bp.post("/orders")
@jwt_required(optional=True)
def create_order():
    """POST /api/orders — create an order. Works for guests (no JWT).

    Body: { items: [{dish_id, qty}], delivery_address, delivery_date,
            special_notes, guest_name, guest_phone }
    Prices are always recomputed server-side from the Dish table.
    """
    data = request.get_json(silent=True) or {}
    raw_items = data.get("items") or []
    if not raw_items:
        return jsonify({"error": "Your cart is empty."}), 400

    items_out = []
    subtotal = 0.0
    for entry in raw_items:
        dish = db.session.get(Dish, entry.get("dish_id"))
        if not dish or not dish.is_available:
            return jsonify({"error": f"Dish #{entry.get('dish_id')} is not available."}), 400
        try:
            qty = max(1, int(entry.get("qty", 1)))
        except (TypeError, ValueError):
            qty = 1
        subtotal += dish.price * qty
        items_out.append({"dish_id": dish.id, "name": dish.name, "qty": qty, "price": dish.price})

    user = current_user()
    delivery_fee = current_app.config["DELIVERY_FEE"]
    total = subtotal + delivery_fee

    order = Order(
        user_id=user.id if user else None,
        guest_name=(data.get("guest_name") or "").strip() or (user.name if user else None),
        guest_phone=(data.get("guest_phone") or "").strip() or (user.phone if user else None),
        items=json.dumps(items_out),
        total_amount=total,
        delivery_address=(data.get("delivery_address") or "").strip() or None,
        delivery_date=parse_date(data.get("delivery_date")),
        special_notes=(data.get("special_notes") or "").strip() or None,
    )
    db.session.add(order)
    db.session.commit()
    return jsonify({"order": order.to_dict()}), 201


@orders_bp.get("/orders")
@jwt_required()
def list_orders():
    user = current_user()
    orders = Order.query.filter_by(user_id=user.id).order_by(Order.created_at.desc()).all()
    return jsonify({"orders": [o.to_dict() for o in orders]})


@orders_bp.get("/orders/<int:order_id>")
@jwt_required(optional=True)
def get_order(order_id):
    order = db.session.get(Order, order_id)
    if not order:
        return jsonify({"error": "Order not found."}), 404
    user = current_user()
    if user is None or (user.id != order.user_id and not user.is_admin):
        return jsonify({"error": "Order not found."}), 404
    return jsonify({"order": order.to_dict()})


@orders_bp.post("/orders/<int:order_id>/payment")
@jwt_required(optional=True)
def confirm_payment(order_id):
    """Simulated M-Pesa STK push confirmation. Stores the transaction id.

    Gate: owner/admin JWT, or a guest supplying the order's phone.
    """
    order = db.session.get(Order, order_id)
    if not order:
        return jsonify({"error": "Order not found."}), 404
    data = request.get_json(silent=True) or {}
    if not can_access_order(order, phone=data.get("phone")):
        return jsonify({"error": "You can only confirm payment for your own order."}), 403
    order.mpesa_transaction_id = data.get("mpesa_transaction_id") or f"SIM{order.id:06d}"
    if order.status == "pending":
        order.status = "paid"
    db.session.commit()
    return jsonify({"order": order.to_dict()})


@orders_bp.post("/orders/<int:order_id>/whatsapp")
@jwt_required(optional=True)
def whatsapp_summary(order_id):
    """Build the structured message and return WhatsApp deep links.

    Gate: owner/admin JWT, or a guest supplying the order's phone.
    """
    order = db.session.get(Order, order_id)
    if not order:
        return jsonify({"error": "Order not found."}), 404
    data = request.get_json(silent=True) or {}
    if not can_access_order(order, phone=data.get("phone")):
        return jsonify({"error": "You can only view your own order summary."}), 403

    business = current_app.config["BUSINESS_WHATSAPP"]
    message = build_whatsapp_message(order)
    encoded = quote(message)
    return jsonify({
        "message": message,
        "app_url": f"whatsapp://send?phone={business}&text={encoded}",
        "web_url": f"https://web.whatsapp.com/send?phone={business}&text={encoded}",
    })
