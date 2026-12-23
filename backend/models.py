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
    driver_id = db.Column(db.Integer, db.ForeignKey("drivers.id"), nullable=True)
    delivery_lat = db.Column(db.Float, nullable=True)
    delivery_lng = db.Column(db.Float, nullable=True)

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
            "driver_id": self.driver_id,
            "delivery_lat": self.delivery_lat,
            "delivery_lng": self.delivery_lng,
        }


# --------------------------------------------------------------------------
# Catering
# --------------------------------------------------------------------------
class Package(db.Model):
    """A per-head catering package (e.g. Kawaida, Sherehe, Karamu)."""

    __tablename__ = "packages"

    id = db.Column(db.Integer, primary_key=True)
    slug = db.Column(db.String(60), unique=True, nullable=False)
    name = db.Column(db.String(80), nullable=False)
    tagline = db.Column(db.String(160))
    description = db.Column(db.Text)
    price_per_head = db.Column(db.Float, nullable=False)  # KES
    min_guests = db.Column(db.Integer, default=50)
    menu_items = db.Column(db.JSON, default=list)  # ["Pilau", "Beef stew", ...]
    inclusions = db.Column(db.JSON, default=list)  # ["Chafing dishes", ...]
    image_url = db.Column(db.String(500))
    is_featured = db.Column(db.Boolean, default=False)
    is_active = db.Column(db.Boolean, default=True)
    sort_order = db.Column(db.Integer, default=0)

    def to_dict(self):
        return {
            "id": self.id,
            "slug": self.slug,
            "name": self.name,
            "tagline": self.tagline,
            "description": self.description,
            "price_per_head": self.price_per_head,
            "min_guests": self.min_guests,
            "menu_items": self.menu_items or [],
            "inclusions": self.inclusions or [],
            "image_url": self.image_url,
            "is_featured": self.is_featured,
            "is_active": self.is_active,
            "sort_order": self.sort_order,
        }


class Lead(db.Model):
    """An event quote request or a general contact message."""

    __tablename__ = "leads"

    id = db.Column(db.Integer, primary_key=True)
    reference = db.Column(db.String(20), unique=True, index=True)
    kind = db.Column(db.String(20), default="event")  # event | general
    status = db.Column(db.String(20), default="new", index=True)

    name = db.Column(db.String(100), nullable=False)
    phone = db.Column(db.String(20), nullable=False)
    email = db.Column(db.String(120))
    organisation = db.Column(db.String(120))
    message = db.Column(db.Text)

    event_type = db.Column(db.String(30))
    event_date = db.Column(db.Date, index=True)
    venue = db.Column(db.String(200))
    zone = db.Column(db.String(30))
    guests = db.Column(db.Integer)
    service_style = db.Column(db.String(20))
    package_id = db.Column(db.Integer, db.ForeignKey("packages.id"), nullable=True)
    add_ons = db.Column(db.JSON, default=list)
    estimate = db.Column(db.JSON)  # snapshot of pricing.estimate_quote()
    estimate_total = db.Column(db.Float)

    admin_notes = db.Column(db.Text)
    created_at = db.Column(db.DateTime, default=utcnow, index=True)
    updated_at = db.Column(db.DateTime, default=utcnow, onupdate=utcnow)

    package = db.relationship("Package")

    def to_dict(self):
        return {
            "id": self.id,
            "reference": self.reference,
            "kind": self.kind,
            "status": self.status,
            "name": self.name,
            "phone": self.phone,
            "email": self.email,
            "organisation": self.organisation,
            "message": self.message,
            "event_type": self.event_type,
            "event_date": self.event_date.isoformat() if self.event_date else None,
            "venue": self.venue,
            "zone": self.zone,
            "guests": self.guests,
            "service_style": self.service_style,
            "package": self.package.to_dict() if self.package else None,
            "add_ons": self.add_ons or [],
            "estimate": self.estimate,
            "estimate_total": self.estimate_total,
            "admin_notes": self.admin_notes,
            "created_at": self.created_at.isoformat() if self.created_at else None,
            "updated_at": self.updated_at.isoformat() if self.updated_at else None,
        }


class GalleryItem(db.Model):
    __tablename__ = "gallery_items"

    id = db.Column(db.Integer, primary_key=True)
    image_url = db.Column(db.String(500), nullable=False)
    caption = db.Column(db.String(200))
    event_type = db.Column(db.String(30))
    sort_order = db.Column(db.Integer, default=0)
    is_published = db.Column(db.Boolean, default=True)

    def to_dict(self):
        return {
            "id": self.id,
            "image_url": self.image_url,
            "caption": self.caption,
            "event_type": self.event_type,
            "sort_order": self.sort_order,
            "is_published": self.is_published,
        }


class Testimonial(db.Model):
    __tablename__ = "testimonials"

    id = db.Column(db.Integer, primary_key=True)
    quote = db.Column(db.Text, nullable=False)
    name = db.Column(db.String(100), nullable=False)
    organisation = db.Column(db.String(120))
    event_type = db.Column(db.String(30))
    rating = db.Column(db.Integer, default=5)
    is_sample = db.Column(db.Boolean, default=True)  # demo content, labelled in the UI
    is_published = db.Column(db.Boolean, default=True)
    sort_order = db.Column(db.Integer, default=0)

    def to_dict(self):
        return {
            "id": self.id,
            "quote": self.quote,
            "name": self.name,
            "organisation": self.organisation,
            "event_type": self.event_type,
            "rating": self.rating,
            "is_sample": self.is_sample,
            "is_published": self.is_published,
            "sort_order": self.sort_order,
        }


class Driver(db.Model):
    """A delivery driver who shares their location from a phone browser."""

    __tablename__ = "drivers"

    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(100), nullable=False)
    phone = db.Column(db.String(20))
    vehicle = db.Column(db.String(80))
    is_active = db.Column(db.Boolean, default=True)
    share_token = db.Column(db.String(64), unique=True, nullable=False)
    last_lat = db.Column(db.Float, nullable=True)
    last_lng = db.Column(db.Float, nullable=True)
    last_seen_at = db.Column(db.DateTime, nullable=True)
    created_at = db.Column(db.DateTime, default=utcnow)

    def to_dict(self, include_token=False):
        data = {
            "id": self.id,
            "name": self.name,
            "phone": self.phone,
            "vehicle": self.vehicle,
            "is_active": self.is_active,
            "last_lat": self.last_lat,
            "last_lng": self.last_lng,
            "last_seen_at": self.last_seen_at.isoformat() if self.last_seen_at else None,
            "created_at": self.created_at.isoformat() if self.created_at else None,
        }
        if include_token:
            data["share_token"] = self.share_token
            data["share_url"] = f"/driver/share?token={self.share_token}"
        return data
