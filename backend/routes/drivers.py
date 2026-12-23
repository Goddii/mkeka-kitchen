"""Driver location sharing — public endpoints keyed by a share token."""
from datetime import datetime, timezone

from flask import Blueprint, jsonify, request

from models import Driver, db

drivers_bp = Blueprint("drivers", __name__)


def _token():
    return request.args.get("token") or (request.get_json(silent=True) or {}).get("token")


@drivers_bp.get("/me")
def driver_me():
    token = _token()
    driver = Driver.query.filter_by(share_token=token).first() if token else None
    if not driver:
        return jsonify({"error": "Driver not found."}), 404
    return jsonify({"driver": driver.to_dict(include_token=True)})


@drivers_bp.post("/location")
def update_location():
    payload = request.get_json(silent=True) or {}
    token = payload.get("token") or request.args.get("token")
    driver = Driver.query.filter_by(share_token=token).first() if token else None
    if not driver:
        return jsonify({"error": "Driver not found."}), 404
    try:
        lat = float(payload.get("lat"))
        lng = float(payload.get("lng"))
    except (TypeError, ValueError):
        return jsonify({"error": "Latitude and longitude are required."}), 400
    if not (-90 <= lat <= 90 and -180 <= lng <= 180):
        return jsonify({"error": "Invalid coordinates."}), 400
    driver.last_lat = lat
    driver.last_lng = lng
    driver.last_seen_at = datetime.now(timezone.utc)
    driver.is_active = True
    db.session.commit()
    return jsonify({"ok": True, "driver": driver.to_dict()})
