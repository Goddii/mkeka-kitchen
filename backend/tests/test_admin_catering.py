from tests.conftest import future


def test_admin_endpoints_require_admin(client):
    for path in ("/api/admin/leads", "/api/admin/events", "/api/admin/catering-stats", "/api/admin/packages"):
        assert client.get(path).status_code == 401


def test_non_admin_user_is_forbidden(client):
    reg = client.post("/api/auth/register", json={"phone": "0733111222", "name": "Guest", "password": "password123"})
    headers = {"Authorization": f"Bearer {reg.json['access_token']}"}

    assert client.get("/api/admin/leads", headers=headers).status_code == 403


def test_lead_pipeline_update_and_stats(client, admin_headers, lead_payload):
    lead = client.post("/api/leads", json=lead_payload).json["lead"]

    listed = client.get("/api/admin/leads?status=new", headers=admin_headers).json["leads"]
    updated = client.put(
        f"/api/admin/leads/{lead['id']}", json={"status": "quoted", "admin_notes": "Called, sent PDF"},
        headers=admin_headers,
    )
    stats = client.get("/api/admin/catering-stats", headers=admin_headers).json

    assert [l["id"] for l in listed] == [lead["id"]]
    assert updated.json["lead"]["status"] == "quoted"
    assert updated.json["lead"]["admin_notes"] == "Called, sent PDF"
    assert stats["leads_by_status"]["quoted"] == 1
    assert stats["pipeline_value"] == lead["estimate_total"]


def test_lead_update_rejects_invalid_status(client, admin_headers, lead_payload):
    lead = client.post("/api/leads", json=lead_payload).json["lead"]

    res = client.put(f"/api/admin/leads/{lead['id']}", json={"status": "maybe"}, headers=admin_headers)

    assert res.status_code == 400


def test_events_calendar_filters_by_month(client, admin_headers, lead_payload):
    client.post("/api/leads", json=lead_payload)
    month = lead_payload["event_date"][:7]

    events = client.get(f"/api/admin/events?month={month}", headers=admin_headers).json["events"]
    other = client.get("/api/admin/events?month=2001-01", headers=admin_headers).json["events"]

    assert len(events) == 1 and other == []


def test_package_crud_and_soft_delete_when_referenced(client, admin_headers, lead_payload):
    created = client.post(
        "/api/admin/packages",
        json={"slug": "chakula", "name": "Chakula", "price_per_head": 800, "min_guests": 30, "menu_items": ["Pilau"]},
        headers=admin_headers,
    )
    pkg_id = created.json["item"]["id"]
    client.put(f"/api/admin/packages/{pkg_id}", json={"price_per_head": 850}, headers=admin_headers)
    client.post("/api/leads", json={**lead_payload, "package_id": pkg_id, "guests": 40})

    client.delete(f"/api/admin/packages/{pkg_id}", headers=admin_headers)
    packages = client.get("/api/admin/packages", headers=admin_headers).json["packages"]
    public = client.get("/api/packages").json["packages"]

    kept = next(p for p in packages if p["id"] == pkg_id)
    assert kept["price_per_head"] == 850 and kept["is_active"] is False
    assert pkg_id not in [p["id"] for p in public]


def test_package_create_validates_required_and_numbers(client, admin_headers):
    missing = client.post("/api/admin/packages", json={"name": "X"}, headers=admin_headers)
    bad = client.post(
        "/api/admin/packages", json={"slug": "x", "name": "X", "price_per_head": "lots"}, headers=admin_headers
    )

    assert missing.status_code == 400 and bad.status_code == 400


def test_gallery_and_testimonial_crud(client, admin_headers):
    item = client.post(
        "/api/admin/gallery", json={"image_url": "/x.jpg", "event_type": "wedding"}, headers=admin_headers
    ).json["item"]
    bad_rating = client.post(
        "/api/admin/testimonials", json={"quote": "Great", "name": "A", "rating": 9}, headers=admin_headers
    )

    assert client.delete(f"/api/admin/gallery/{item['id']}", headers=admin_headers).status_code == 200
    assert client.delete("/api/admin/gallery/9999", headers=admin_headers).status_code == 404
    assert bad_rating.status_code == 400


def test_update_cannot_blank_required_fields_or_zero_min_guests(client, admin_headers, package_id):
    blank = client.put(f"/api/admin/packages/{package_id}", json={"slug": ""}, headers=admin_headers)
    zero = client.put(f"/api/admin/packages/{package_id}", json={"min_guests": 0}, headers=admin_headers)

    assert blank.status_code == 400 and "slug" in blank.json["error"]
    assert zero.status_code == 400
