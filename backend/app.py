"""Mkeka Kitchen — Flask application entry point.

Run (development):
    cd backend
    python3 -m venv .venv && .venv/bin/pip install -r requirements.txt
    .venv/bin/python app.py          # serves on http://localhost:5001
"""
from flask import Flask, jsonify, request
from flask_compress import Compress
from flask_cors import CORS
from flask_jwt_extended import JWTManager
from werkzeug.middleware.proxy_fix import ProxyFix

from config import Config, validate_config
from demo_data import purge_demo_submissions
from extensions import limiter
from models import db
from seed_data import seed_if_empty


def _migrate_schema():
    """Non-breaking schema additions for databases created before this change.

    Adds columns that newer models expect without requiring Flask-Migrate.
    Works on SQLite (dev) and PostgreSQL (prod).
    """
    from sqlalchemy import inspect, text

    insp = inspect(db.engine)
    if "orders" in insp.get_table_names():
        cols = {c["name"] for c in insp.get_columns("orders")}
        for col, ddl in (
            ("driver_id", "INTEGER"),
            ("delivery_lat", "REAL"),
            ("delivery_lng", "REAL"),
        ):
            if col not in cols:
                db.session.execute(text(f"ALTER TABLE orders ADD COLUMN {col} {ddl}"))
        db.session.commit()
    if "dishes" in insp.get_table_names():
        cols = {c["name"] for c in insp.get_columns("dishes")}
        if "chef_venue" not in cols:
            db.session.execute(
                text("ALTER TABLE dishes ADD COLUMN chef_venue VARCHAR(120) DEFAULT 'Mkeka Kitchen'")
            )
            # Backfill the seeded dishes' intended venues. Target by image_url
            # (unique per dish) — chef_name is NOT unique across dishes.
            from seed_data import DISHE

            for data in DISHE.values():
                if data.get("chef_venue") and data.get("image_url"):
                    db.session.execute(
                        text(
                            "UPDATE dishes SET chef_venue = :v "
                            "WHERE image_url = :u AND chef_venue = 'Mkeka Kitchen'"
                        ),
                        {"v": data["chef_venue"], "u": data["image_url"]},
                    )
            db.session.commit()


def create_app(config_class=Config):
    app = Flask(__name__)
    app.config.from_object(config_class)
    validate_config(app.config)

    if app.config["IS_PRODUCTION"]:
        # Behind Render/Railway's proxy: trust one hop for client IP (rate limits).
        app.wsgi_app = ProxyFix(app.wsgi_app, x_for=1, x_proto=1)

    db.init_app(app)
    JWTManager(app)
    limiter.init_app(app)
    # CORS for API consumers; the frontend also uses a Vite dev proxy.
    CORS(app, resources={r"/api/*": {"origins": app.config["CORS_ORIGINS"]}})
    # gzip compression for JSON payloads (performance requirement).
    Compress(app)

    from routes.admin import admin_bp
    from routes.admin_catering import admin_catering_bp
    from routes.auth import auth_bp
    from routes.drivers import drivers_bp
    from routes.catering import catering_bp
    from routes.dishes import dishes_bp
    from routes.orders import orders_bp

    app.register_blueprint(auth_bp, url_prefix="/api/auth")
    app.register_blueprint(dishes_bp, url_prefix="/api")
    app.register_blueprint(orders_bp, url_prefix="/api")
    app.register_blueprint(catering_bp, url_prefix="/api")
    app.register_blueprint(admin_bp, url_prefix="/api/admin")
    app.register_blueprint(admin_catering_bp, url_prefix="/api/admin")
    app.register_blueprint(drivers_bp, url_prefix="/api/driver")

    @app.before_request
    def expire_demo_submissions():
        # Cheap indexed delete; only runs for admin traffic in demo mode.
        if app.config["DEMO_MODE"] and request.path.startswith("/api/admin/"):
            purge_demo_submissions(app.config)

    @app.after_request
    def security_headers(response):
        response.headers.setdefault("X-Content-Type-Options", "nosniff")
        response.headers.setdefault("X-Frame-Options", "DENY")
        response.headers.setdefault("Referrer-Policy", "strict-origin-when-cross-origin")
        if app.config["IS_PRODUCTION"]:
            response.headers.setdefault("Strict-Transport-Security", "max-age=31536000; includeSubDomains")
        return response

    @app.errorhandler(429)
    def rate_limited(_error):
        return jsonify({"error": "Too many requests. Please wait a moment and try again."}), 429

    @app.get("/api/health")
    def health():
        return jsonify({"status": "ok", "service": "mkeka-kitchen-api"})

    with app.app_context():
        db.create_all()
        _migrate_schema()  # add new columns to pre-existing databases
        seed_if_empty(app.config)  # first-run seeding (idempotent)

    return app


if __name__ == "__main__":
    # Development server only; production runs `gunicorn wsgi:app`.
    # 5001 avoids clashes with other local services; the Vite proxy targets this port.
    dev_app = create_app()
    dev_app.run(host="127.0.0.1", port=5001, debug=not dev_app.config["IS_PRODUCTION"])
