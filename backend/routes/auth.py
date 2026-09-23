"""Authentication routes: register, login."""
from flask import Blueprint, jsonify, request
from flask_jwt_extended import create_access_token

from extensions import limiter
from models import User, db
from validation import ValidationError, clean_email, clean_text, normalize_phone

auth_bp = Blueprint("auth", __name__)

MIN_PASSWORD_LENGTH = 8
MAX_PASSWORD_LENGTH = 128


def issue_token(user):
    return create_access_token(
        identity=str(user.id), additional_claims={"is_admin": user.is_admin}
    )


@auth_bp.post("/register")
@limiter.limit("5 per minute; 30 per day")
def register():
    data = request.get_json(silent=True) or {}
    phone = normalize_phone(data.get("phone", ""))
    if not phone:
        return jsonify({"error": "Enter a valid Kenyan phone number (e.g. 0712 345 678 or +254712345678)."}), 400

    password = data.get("password") or ""
    try:
        name = clean_text(data.get("name"), "Name", 100, required=True)
        email = clean_email(data.get("email"))
    except ValidationError as err:
        return jsonify({"error": str(err)}), 400

    if not MIN_PASSWORD_LENGTH <= len(password) <= MAX_PASSWORD_LENGTH:
        return jsonify({"error": f"Password must be at least {MIN_PASSWORD_LENGTH} characters."}), 400

    if User.query.filter_by(phone=phone).first():
        return jsonify({"error": "That phone number is already registered. Try logging in."}), 409

    user = User(phone=phone, name=name)
    user.set_password(password)
    if email:
        if User.query.filter_by(email=email).first():
            return jsonify({"error": "That email is already registered."}), 409
        user.email = email

    db.session.add(user)
    db.session.commit()
    return jsonify({"access_token": issue_token(user), "user": user.to_dict()}), 201


@auth_bp.post("/login")
@limiter.limit("10 per minute; 100 per day")
def login():
    data = request.get_json(silent=True) or {}
    phone = normalize_phone(data.get("phone", ""))
    password = data.get("password") or ""

    user = User.query.filter_by(phone=phone).first() if phone else None
    if not user or not user.check_password(password):
        return jsonify({"error": "Invalid phone number or password."}), 401

    return jsonify({"access_token": issue_token(user), "user": user.to_dict()}), 200
