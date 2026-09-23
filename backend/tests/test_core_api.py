from app import create_app
from config import TestingConfig
from models import Dish, db


def _first_dish_id(app):
    with app.app_context():
        return Dish.query.filter(Dish.rank > 0).first().id


def _guest_order(client, dish_id, qty=2):
    return client.post("/api/orders", json={
        "items": [{"dish_id": dish_id, "qty": qty}], "guest_name": "Achieng",
        "guest_phone": "0712 345 678", "delivery_address": "Kilimani",
    })


def test_health(client):
    assert client.get("/api/health").json["status"] == "ok"


def test_register_rejects_short_password_and_bad_phone(client):
    short = client.post("/api/auth/register", json={"phone": "0711000000", "name": "A", "password": "123"})
    phone = client.post("/api/auth/register", json={"phone": "123", "name": "A", "password": "password123"})

    assert short.status_code == 400 and phone.status_code == 400


def test_login_wrong_password(client):
    res = client.post("/api/auth/login", json={"phone": "0700000000", "password": "nope"})

    assert res.status_code == 401


def test_guest_order_prices_server_side_and_caps_quantity(app, client):
    dish_id = _first_dish_id(app)

    res = client.post("/api/orders", json={"items": [{"dish_id": dish_id, "qty": 10**9, "price": 1}]})

    order = res.json["order"]
    assert res.status_code == 201
    assert order["items"][0]["qty"] == 500
    assert order["items"][0]["price"] > 1


def test_order_rejects_invalid_phone_and_empty_cart(app, client):
    dish_id = _first_dish_id(app)

    assert client.post("/api/orders", json={"items": []}).status_code == 400
    bad = client.post("/api/orders", json={"items": [{"dish_id": dish_id}], "guest_phone": "12"})
    assert bad.status_code == 400


def test_guest_can_fetch_own_order_with_phone_only(app, client):
    order_id = _guest_order(client, _first_dish_id(app)).json["order"]["id"]

    assert client.get(f"/api/orders/{order_id}?phone=+254712345678").status_code == 200
    assert client.get(f"/api/orders/{order_id}?phone=0799999999").status_code == 404
    assert client.get(f"/api/orders/{order_id}").status_code == 404


def test_payment_requires_matching_phone(app, client):
    order_id = _guest_order(client, _first_dish_id(app)).json["order"]["id"]

    denied = client.post(f"/api/orders/{order_id}/payment", json={"phone": "0799999999"})
    paid = client.post(f"/api/orders/{order_id}/payment", json={"phone": "0712345678"})

    assert denied.status_code == 403
    assert paid.json["order"]["status"] == "paid"


def test_like_and_unlike_never_go_negative(app, client):
    dish_id = _first_dish_id(app)
    with app.app_context():
        db.session.get(Dish, dish_id).likes = 0
        db.session.commit()

    assert client.post(f"/api/dishes/{dish_id}/like").json["likes"] == 1
    assert client.delete(f"/api/dishes/{dish_id}/like").json["likes"] == 0
    assert client.delete(f"/api/dishes/{dish_id}/like").json["likes"] == 0


def test_reseed_blocked_outside_demo_mode(client, admin_headers):
    class NoDemo(TestingConfig):
        DEMO_MODE = False
        ADMIN_PHONE = "0711223344"
        ADMIN_PASSWORD = "strongpass1"

    prod_like = create_app(NoDemo).test_client()
    login = prod_like.post("/api/auth/login", json={"phone": "0711223344", "password": "strongpass1"})
    headers = {"Authorization": f"Bearer {login.json['access_token']}"}

    assert prod_like.post("/api/admin/seed", headers=headers).status_code == 403
    assert client.post("/api/admin/seed", headers=admin_headers).status_code == 200


def test_login_is_rate_limited():
    class Limited(TestingConfig):
        RATELIMIT_ENABLED = True

    limited = create_app(Limited).test_client()
    codes = [limited.post("/api/auth/login", json={"phone": "0700000000", "password": "x"}).status_code
             for _ in range(12)]

    assert codes[-1] == 429
