import os
import sys
from datetime import date, timedelta

import pytest

sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

from app import create_app  # noqa: E402
from config import TestingConfig  # noqa: E402
from models import Package, db  # noqa: E402
from seed_data import DEMO_ADMIN_PASSWORD, DEMO_ADMIN_PHONE  # noqa: E402


@pytest.fixture()
def app():
    application = create_app(TestingConfig)
    yield application
    with application.app_context():
        db.session.remove()
        db.drop_all()


@pytest.fixture()
def client(app):
    return app.test_client()


@pytest.fixture()
def admin_headers(client):
    res = client.post("/api/auth/login", json={"phone": DEMO_ADMIN_PHONE, "password": DEMO_ADMIN_PASSWORD})
    assert res.status_code == 200
    return {"Authorization": f"Bearer {res.json['access_token']}"}


@pytest.fixture()
def package_id(app):
    with app.app_context():
        return Package.query.filter_by(slug="sherehe").first().id


def future(days=30):
    return (date.today() + timedelta(days=days)).isoformat()


@pytest.fixture()
def lead_payload(package_id):
    return {
        "name": "Wanjiru Kamau",
        "phone": "0712 345 678",
        "email": "wanjiru@example.com",
        "event_type": "wedding",
        "event_date": future(),
        "venue": "Karen Country Club",
        "zone": "nairobi_outer",
        "guests": 150,
        "service_style": "buffet",
        "package_id": package_id,
        "add_ons": ["staff", "cake"],
    }
