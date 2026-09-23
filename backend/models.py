"""Mkeka Kitchen — SQLAlchemy models."""
import json
from datetime import datetime, timezone

from flask_sqlalchemy import SQLAlchemy
from werkzeug.security import check_password_hash, generate_password_hash

db = SQLAlchemy()


def utcnow():
    return datetime.now(timezone.utc)


class User(db.Model):
    __tablename__ = "users"

    id = db.Column(db.Integer, primary_key=True)
    phone = db.Column(db.String(20), unique=True, nullable=False)  # +254... normalized
    name = db.Column(db.String(100))
    email = db.Column(db.String(120), unique=True, nullable=True)
    password_hash = db.Column(db.String(256), nullable=True)  # nullable for guest
    is_admin = db.Column(db.Boolean, default=False)
    created_at = db.Column(db.DateTime, default=utcnow)

    def set_password(self, password):
        self.password_hash = generate_password_hash(password) if password else None

    def check_password(self, password):
        return bool(self.password_hash) and check_password_hash(self.password_hash, password)

    def to_dict(self):
        return {
            "id": self.id,
            "phone": self.phone,
            "name": self.name,
            "email": self.email,
            "is_admin": self.is_admin,
            "created_at": self.created_at.isoformat() if self.created_at else None,
        }


class Dish(db.Model):
    __tablename__ = "dishes"

    id = db.Column(db.Integer, primary_key=True)
    rank = db.Column(db.Integer, default=0)
    name = db.Column(db.String(100), nullable=False)
    subtitle = db.Column(db.String(100))
    description = db.Column(db.Text)
    ingredients = db.Column(db.Text)  # comma-separated
    price = db.Column(db.Float, nullable=False)  # KES
    rating = db.Column(db.Float, default=4.5)
    chef_name = db.Column(db.String(100))
    chef_bio = db.Column(db.Text)
    chef_venue = db.Column(db.String(120), nullable=True)  # venue/restaurant subtitle (reference-video card)
    image_url = db.Column(db.String(500))
    accent_color = db.Column(db.String(7), default="#D4A017")
    category = db.Column(db.String(50), default="main")  # main, snack, drink
    likes = db.Column(db.Integer, default=0)
    is_available = db.Column(db.Boolean, default=True)

    def to_dict(self):
        return {
            "id": self.id,
            "rank": self.rank,
            "name": self.name,
            "subtitle": self.subtitle,
            "description": self.description,
            "ingredients": [i.strip() for i in (self.ingredients or "").split(",") if i.strip()],
            "price": self.price,
            "rating": self.rating,
            "chef_name": self.chef_name,
            "chef_bio": self.chef_bio,
            "chef_venue": self.chef_venue or "Mkeka Kitchen",
            "image_url": self.image_url,
            "accent_color": self.accent_color,
            "category": self.category,
            "likes": self.likes,
            "is_available": self.is_available,
        }


class Order(db.Model):
    __tablename__ = "orders"

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey("users.id"), nullable=True)  # nullable for guest
    guest_phone = db.Column(db.String(20), nullable=True)
    guest_name = db.Column(db.String(100), nullable=True)
    items = db.Column(db.Text, nullable=False)  # JSON: [{dish_id, name, qty, price}]
    total_amount = db.Column(db.Float, nullable=False)
    status = db.Column(db.String(20), default="pending")  # pending, paid, preparing, delivered
    mpesa_transaction_id = db.Column(db.String(100), nullable=True)  # placeholder
    whatsapp_sent = db.Column(db.Boolean, default=False)
    created_at = db.Column(db.DateTime, default=utcnow)
    delivery_address = db.Column(db.Text, nullable=True)
    delivery_date = db.Column(db.DateTime, nullable=True)  # catering events
    special_notes = db.Column(db.Text, nullable=True)

    def items_list(self):
        try:
            return json.loads(self.items or "[]")
        except (TypeError, ValueError):
            return []

    def to_dict(self):
        return {
            "id": self.id,
            "user_id": self.user_id,
            "guest_phone": self.guest_phone,
            "guest_name": self.guest_name,
            "items": self.items_list(),
            "total_amount": self.total_amount,
            "status": self.status,
            "mpesa_transaction_id": self.mpesa_transaction_id,
            "whatsapp_sent": self.whatsapp_sent,
            "created_at": self.created_at.isoformat() if self.created_at else None,
            "delivery_address": self.delivery_address,
            "delivery_date": self.delivery_date.isoformat() if self.delivery_date else None,
            "special_notes": self.special_notes,
        }
