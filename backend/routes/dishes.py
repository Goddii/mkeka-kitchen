"""Dish routes: public listing, detail, like."""
from flask import Blueprint, jsonify, request

from models import Dish, db

dishes_bp = Blueprint("dishes", __name__)


@dishes_bp.get("/dishes")
def list_dishes():
    """GET /api/dishes?category=&search="""
    query = Dish.query

    category = request.args.get("category")
    if category:
        query = query.filter(Dish.category == category)

    search = request.args.get("search")
    if search:
        like = f"%{search.strip()}%"
        query = query.filter(
            db.or_(
                Dish.name.ilike(like),
                Dish.subtitle.ilike(like),
                Dish.description.ilike(like),
                Dish.ingredients.ilike(like),
            )
        )

    # Ranked mains first; unranked items (drinks) sort after them.
    rank_zero = db.case((Dish.rank == 0, 1), else_=0)
    dishes = query.order_by(rank_zero, Dish.rank.asc(), Dish.id.asc()).all()
    return jsonify({"dishes": [d.to_dict() for d in dishes]})


@dishes_bp.get("/dishes/<int:dish_id>")
def get_dish(dish_id):
    dish = db.session.get(Dish, dish_id)
    if not dish:
        return jsonify({"error": "Dish not found."}), 404
    return jsonify({"dish": dish.to_dict()})


@dishes_bp.post("/dishes/<int:dish_id>/like")
def like_dish(dish_id):
    dish = db.session.get(Dish, dish_id)
    if not dish:
        return jsonify({"error": "Dish not found."}), 404
    dish.likes += 1
    db.session.commit()
    return jsonify({"likes": dish.likes})
