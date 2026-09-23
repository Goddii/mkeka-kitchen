"""Authentication routes: register, login."""
import re

from flask import Blueprint, jsonify, request
from flask_jwt_extended import create_access_token

from models import User, db

auth_bp = Blueprint("auth", __name__)

# Kenyan mobile numbers: 0712..., +254712..., 254712..., 712...
PHONE_RAW = re.compile(r"^(\+?254|0)?[71]\d{8}$")
PHONE_NORMALIZED = re.compile(r"^254[71]\d{8}$")


def normalize_phone(raw):
    """Return a normalized +2547... style string, or None if invalid."""
    p = (raw or "").strip().replace(" ", "").replace("-", "")
    if not PHONE_RAW.match(p):
        return None
    if p.startswith("+"):
        p = p[1:]
    if p.startswith("0"):
        p = "254" + p[1:]
    if len(p) == 9:  # bare 712345678
        p = "254" + p
    return p if PHONE_NORMALIZED.match(p) else None


def issue_token(user):
    return create_access_token(
        identity=str(user.id), additional_claims={"is_admin": user.is_admin}
    )


@auth_bp.post("/register")
def register():
    data = request.get_json(silent=True) or {}
    phone = normalize_phone(data.get("phone", ""))
    if not phone:
        return jsonify({"error": "Enter a valid Kenyan phone number (e.g. 0712 345 678 or +254712345678)."}), 400

    name = (data.get("name") or "").strip()
    password = (data.get("password") or "").strip()

    if not name:
        return jsonify({"error": "Name is required to create an account."}), 400

    if not password:
        return jsonify({"error": "Password is required to create an account."}), 400

    if User.query.filter_by(phone=phone).first():
        return jsonify({"error": "That phone number is already registered. Try logging in."}), 409

    user = User(phone=phone, name=name)
    user.set_password(password)
    if data.get("email"):
        user.email = data["email"].strip().lower()

    db.session.add(user)
    db.session.commit()
    return jsonify({"access_token": issue_token(user), "user": user.to_dict()}), 201


@auth_bp.post("/login")
def login():
    data = request.get_json(silent=True) or {}
    phone = normalize_phone(data.get("phone", ""))
    password = data.get("password") or ""

    user = User.query.filter_by(phone=phone).first() if phone else None
    if not user or not user.check_password(password):
        return jsonify({"error": "Invalid phone number or password."}), 401

    return jsonify({"access_token": issue_token(user), "user": user.to_dict()}), 200
