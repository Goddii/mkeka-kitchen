from datetime import datetime, timedelta

from app import create_app
from config import TestingConfig
from models import Lead, Order, User, db
from seed_data import DEMO_ADMIN_PASSWORD, DEMO_ADMIN_PHONE


def _backdate_all(app, hours):
    with app.app_context():
        past = datetime.utcnow() - timedelta(hours=hours)
        Lead.query.update({Lead.created_at: past})
        Order.query.update({Order.created_at: past})
        db.session.commit()


def test_old_demo_submissions_are_purged_on_admin_access(app, client, admin_headers, lead_payload):
    client.post("/api/leads", json=lead_payload)
    _backdate_all(app, hours=25)
    client.post("/api/leads", json=lead_payload)  # fresh one stays

    leads = client.get("/api/admin/leads", headers=admin_headers).json["leads"]

    assert len(leads) == 1


def test_reseed_wipes_all_demo_submissions(app, client, admin_headers, lead_payload):
    client.post("/api/leads", json=lead_payload)

    client.post("/api/admin/seed", headers=admin_headers)

    with app.app_context():
        assert Lead.query.count() == 0 and Order.query.count() == 0


def test_demo_admin_is_revoked_when_demo_mode_is_turned_off(tmp_path):
    db_url = f"sqlite:///{tmp_path / 'shared.db'}"

    class Demo(TestingConfig):
        SQLALCHEMY_DATABASE_URI = db_url

    class Real(Demo):
        DEMO_MODE = False
        ADMIN_PHONE = "0711223344"
        ADMIN_PASSWORD = "strongpass1"

    create_app(Demo)
    real_app = create_app(Real)
    client = real_app.test_client()

    demo_login = client.post("/api/auth/login", json={"phone": DEMO_ADMIN_PHONE, "password": DEMO_ADMIN_PASSWORD})
    with real_app.app_context():
        demo_user = User.query.filter_by(phone=DEMO_ADMIN_PHONE).first()
        assert demo_user.is_admin is False
    assert demo_login.status_code == 401
    real_login = client.post("/api/auth/login", json={"phone": "0711223344", "password": "strongpass1"})
    assert real_login.json["user"]["is_admin"] is True
