"""Order routes: create (guest or auth), history, detail, payment, WhatsApp."""
import json
from datetime import datetime

from flask import Blueprint, current_app, jsonify, request
from flask_jwt_extended import get_jwt_identity, jwt_required
from urllib.parse import quote

from extensions import limiter
from models import Dish, Order, User, db
from validation import ValidationError, clean_text, normalize_phone

orders_bp = Blueprint("orders", __name__)

MAX_LINE_ITEMS = 40
MAX_QTY_PER_ITEM = 500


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
    supplied = normalize_phone(phone)
    stored = normalize_phone(order.guest_phone) or order.guest_phone
    return bool(supplied and stored and supplied == stored)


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
@limiter.limit("10 per minute; 100 per day")
@jwt_required(optional=True)
def create_order():
    """POST /api/orders — create an order. Works for guests (no JWT).

    Body: { items: [{dish_id, qty}], delivery_address, delivery_date,
            special_notes, guest_name, guest_phone }
    Prices are always recomputed server-side from the Dish table.
    """
    data = request.get_json(silent=True) or {}
    raw_items = data.get("items") or []
    if not isinstance(raw_items, list) or not raw_items:
        return jsonify({"error": "Your cart is empty."}), 400
    if len(raw_items) > MAX_LINE_ITEMS:
        return jsonify({"error": f"Orders are limited to {MAX_LINE_ITEMS} different items."}), 400
    try:
        guest_name = clean_text(data.get("guest_name"), "Name", 100)
        address = clean_text(data.get("delivery_address"), "Delivery address", 300)
        notes = clean_text(data.get("special_notes"), "Notes", 1000)
    except ValidationError as err:
        return jsonify({"error": str(err)}), 400
    guest_phone = None
    if data.get("guest_phone"):
        guest_phone = normalize_phone(data.get("guest_phone"))
        if not guest_phone:
            return jsonify({"error": "Enter a valid Kenyan phone number."}), 400

    items_out = []
    subtotal = 0.0
    for entry in raw_items:
        if not isinstance(entry, dict):
            return jsonify({"error": "Invalid cart item."}), 400
        dish = db.session.get(Dish, entry.get("dish_id"))
        if not dish or not dish.is_available:
            return jsonify({"error": f"Dish #{entry.get('dish_id')} is not available."}), 400
        try:
            qty = min(MAX_QTY_PER_ITEM, max(1, int(entry.get("qty", 1))))
        except (TypeError, ValueError):
            qty = 1
        subtotal += dish.price * qty
        items_out.append({"dish_id": dish.id, "name": dish.name, "qty": qty, "price": dish.price})

    user = current_user()
    delivery_fee = current_app.config["DELIVERY_FEE"]
    total = subtotal + delivery_fee

    order = Order(
        user_id=user.id if user else None,
        guest_name=guest_name or (user.name if user else None),
        guest_phone=guest_phone or (user.phone if user else None),
        items=json.dumps(items_out),
        total_amount=total,
        delivery_address=address,
        delivery_date=parse_date(data.get("delivery_date")),
        special_notes=notes,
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
@limiter.limit("30 per minute")
@jwt_required(optional=True)
def get_order(order_id):
    """Owner/admin via JWT, or a guest via ?phone=<the order's phone>."""
    order = db.session.get(Order, order_id)
    if not order or not can_access_order(order, phone=request.args.get("phone")):
        return jsonify({"error": "Order not found."}), 404
    return jsonify({"order": order.to_dict()})


@orders_bp.post("/orders/<int:order_id>/payment")
@limiter.limit("10 per minute")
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
@limiter.limit("20 per minute")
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

    target = normalize_phone(order.guest_phone) or current_app.config["BUSINESS_WHATSAPP"]
    message = build_whatsapp_message(order)
    encoded = quote(message)
    return jsonify({
        "message": message,
        "app_url": f"whatsapp://send?phone={target}&text={encoded}",
        "web_url": f"https://web.whatsapp.com/send?phone={target}&text={encoded}",
    })
