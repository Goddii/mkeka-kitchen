from datetime import date, timedelta

from models import Lead, db
from tests.conftest import future


def test_config_and_packages_are_public(client):
    config = client.get("/api/catering/config").json
    packages = client.get("/api/packages").json["packages"]

    assert {z["key"] for z in config["zones"]} >= {"nairobi_central", "upcountry"}
    assert config["deposit_percent"] == 50
    assert [p["slug"] for p in packages] == ["kawaida", "sherehe", "karamu"]


def test_estimate_returns_breakdown(client, lead_payload):
    res = client.post("/api/quotes/estimate", json=lead_payload)

    assert res.status_code == 200
    assert res.json["estimate"]["total"] == 242500


def test_estimate_rejects_guests_below_package_minimum(client, lead_payload):
    res = client.post("/api/quotes/estimate", json={**lead_payload, "guests": 10})

    assert res.status_code == 400
    assert "Guest count" in res.json["error"]


def test_estimate_rejects_unknown_add_on(client, lead_payload):
    res = client.post("/api/quotes/estimate", json={**lead_payload, "add_ons": ["helicopter"]})

    assert res.status_code == 400


def test_create_lead_saves_reference_estimate_and_whatsapp_link(client, lead_payload):
    res = client.post("/api/leads", json=lead_payload)

    assert res.status_code == 201
    lead = res.json["lead"]
    assert lead["reference"].startswith(f"MK-{date.today().year}-")
    assert lead["phone"] == "254712345678"
    assert lead["estimate_total"] == 242500
    assert lead["status"] == "new"
    assert res.json["whatsapp_url"].startswith("https://wa.me/")


def test_create_lead_ignores_client_supplied_price(client, lead_payload):
    res = client.post("/api/leads", json={**lead_payload, "estimate_total": 1})

    assert res.json["lead"]["estimate_total"] == 242500


def test_create_lead_rejects_past_or_too_soon_dates(client, lead_payload):
    past = (date.today() - timedelta(days=1)).isoformat()

    assert client.post("/api/leads", json={**lead_payload, "event_date": past}).status_code == 400
    assert client.post("/api/leads", json={**lead_payload, "event_date": future(1)}).status_code == 400


def test_create_lead_requires_name_phone_and_venue(client, lead_payload):
    for field in ("name", "phone", "venue"):
        res = client.post("/api/leads", json={**lead_payload, field: ""})
        assert res.status_code == 400, field


def test_fully_booked_date_is_rejected_and_reported(app, client, lead_payload):
    for _ in range(2):
        created = client.post("/api/leads", json=lead_payload).json["lead"]
        with app.app_context():
            db.session.get(Lead, created["id"]).status = "confirmed"
            db.session.commit()

    availability = client.get(f"/api/availability?date={lead_payload['event_date']}").json
    res = client.post("/api/leads", json=lead_payload)

    assert availability["available"] is False
    assert res.status_code == 409


def test_availability_validates_date(client):
    assert client.get("/api/availability?date=tomorrow").status_code == 400
    assert client.get(f"/api/availability?date={future()}").json["available"] is True


def test_contact_creates_general_lead(client):
    res = client.post("/api/contact", json={"name": "Brian", "phone": "0722000000", "message": "Office lunch?"})

    assert res.status_code == 201
    assert res.json["reference"].startswith("MK-")


def test_contact_requires_message(client):
    res = client.post("/api/contact", json={"name": "Brian", "phone": "0722000000"})

    assert res.status_code == 400


def test_gallery_and_testimonials_are_public(client):
    gallery = client.get("/api/gallery").json["items"]
    weddings = client.get("/api/gallery?event_type=wedding").json["items"]
    testimonials = client.get("/api/testimonials").json["testimonials"]

    assert len(gallery) == 8
    assert weddings and all(item["event_type"] == "wedding" for item in weddings)
    assert all(t["is_sample"] for t in testimonials)
