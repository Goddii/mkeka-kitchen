def test_dish_listing_filters_and_detail(client):
    drinks = client.get("/api/dishes?category=drink").json["dishes"]
    found = client.get("/api/dishes?search=pilau").json["dishes"]

    assert drinks and all(d["category"] == "drink" for d in drinks)
    assert any("Pilau" in d["name"] for d in found)
    assert client.get(f"/api/dishes/{found[0]['id']}").status_code == 200
    assert client.get("/api/dishes/99999").status_code == 404


def test_admin_dish_crud(client, admin_headers):
    created = client.post(
        "/api/admin/dishes", json={"name": "Matoke", "price": "450", "is_available": "false"}, headers=admin_headers
    )
    dish_id = created.json["dish"]["id"]
    updated = client.put(f"/api/admin/dishes/{dish_id}", json={"price": 500}, headers=admin_headers)

    assert created.status_code == 201 and created.json["dish"]["is_available"] is False
    assert updated.json["dish"]["price"] == 500
    assert client.post("/api/admin/dishes", json={}, headers=admin_headers).status_code == 400
    assert client.delete(f"/api/admin/dishes/{dish_id}", headers=admin_headers).status_code == 200
    assert client.delete(f"/api/admin/dishes/{dish_id}", headers=admin_headers).status_code == 404


def test_admin_orders_stats_and_status_flow(client, admin_headers):
    dish_id = client.get("/api/dishes").json["dishes"][0]["id"]
    order = client.post("/api/orders", json={
        "items": [{"dish_id": dish_id, "qty": 1}], "guest_phone": "0712345678",
        "delivery_date": "2030-01-05", "special_notes": "No chilli",
    }).json["order"]

    summary = client.post(f"/api/orders/{order['id']}/whatsapp", json={"phone": "0712345678"}).json
    moved = client.put(f"/api/admin/orders/{order['id']}", json={"status": "preparing"}, headers=admin_headers)
    invalid = client.put(f"/api/admin/orders/{order['id']}", json={"status": "eaten"}, headers=admin_headers)
    listed = client.get("/api/admin/orders?status=preparing", headers=admin_headers).json["orders"]
    stats = client.get("/api/admin/stats", headers=admin_headers).json

    assert "No chilli" in summary["message"] and summary["web_url"].startswith("https://web.whatsapp.com")
    assert moved.json["order"]["status"] == "preparing" and invalid.status_code == 400
    assert [o["id"] for o in listed] == [order["id"]]
    assert stats["total_orders"] == 1 and stats["by_status"]["preparing"] == 1


def test_seeded_photo_paths_are_upgraded_but_custom_images_kept(app):
    from models import Dish, db
    from seed_data import IMAGE_UPGRADES, seed_if_empty

    old, new = next(iter(IMAGE_UPGRADES.items()))
    with app.app_context():
        dishes = Dish.query.limit(2).all()
        dishes[0].image_url = old
        dishes[1].image_url = "/custom/photo.jpg"
        db.session.commit()

        seed_if_empty(app.config)

        assert db.session.get(Dish, dishes[0].id).image_url == new
        assert db.session.get(Dish, dishes[1].id).image_url == "/custom/photo.jpg"
