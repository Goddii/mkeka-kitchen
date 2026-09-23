"""Mkeka Kitchen — Flask application entry point.

Run (development):
    cd backend
    python3 -m venv .venv && .venv/bin/pip install -r requirements.txt
    .venv/bin/python app.py          # serves on http://localhost:5001
"""
from flask import Flask, jsonify
from flask_compress import Compress
from flask_cors import CORS
from flask_jwt_extended import JWTManager

from config import Config
from models import db
from seed_data import seed_if_empty


def _migrate_schema():
    """Non-breaking schema additions for databases created before this change.

    Adds columns that newer models expect without requiring Flask-Migrate.
    Works on SQLite (dev) and PostgreSQL (prod).
    """
    from sqlalchemy import inspect, text

    insp = inspect(db.engine)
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

    db.init_app(app)
    JWTManager(app)
    # CORS for API consumers; the frontend also uses a Vite dev proxy.
    CORS(app, resources={r"/api/*": {"origins": "*"}})
    # gzip compression for JSON payloads (performance requirement).
    Compress(app)

    from routes.admin import admin_bp
    from routes.auth import auth_bp
    from routes.dishes import dishes_bp
    from routes.orders import orders_bp

    app.register_blueprint(auth_bp, url_prefix="/api/auth")
    app.register_blueprint(dishes_bp, url_prefix="/api")
    app.register_blueprint(orders_bp, url_prefix="/api")
    app.register_blueprint(admin_bp, url_prefix="/api/admin")

    @app.get("/api/health")
    def health():
        return jsonify({"status": "ok", "service": "mkeka-kitchen-api"})

    with app.app_context():
        db.create_all()
        _migrate_schema()  # add new columns to pre-existing databases
        seed_if_empty()  # first-run seeding (idempotent)

    return app


app = create_app()

if __name__ == "__main__":
    # 5001 avoids clashes with other local services; the Vite proxy targets this port.
    app.run(host="0.0.0.0", port=5001, debug=True)
