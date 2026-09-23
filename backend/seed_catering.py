"""Demo content for the catering side: packages, gallery, testimonials.

Image paths point at frontend/public/generated/ (see docs/IMAGE-PROMPTS.md).
The frontend shows a neutral placeholder until those files exist.
"""
from models import GalleryItem, Package, Testimonial, db

PACKAGES = [
    {
        "slug": "kawaida",
        "name": "Kawaida",
        "tagline": "Honest, generous home-style food",
        "description": "Our everyday favourite for family gatherings, church events and memorials. Big flavours, fair price.",
        "price_per_head": 950,
        "min_guests": 50,
        "menu_items": ["Pilau or white rice", "Beef stew", "Sukuma wiki", "Chapati", "Kachumbari", "Seasonal fruit"],
        "inclusions": ["Chafing dishes", "Serving utensils", "Setup & clean-up"],
        "image_url": "/generated/f/package-kawaida.jpg",
        "is_featured": False,
        "sort_order": 1,
    },
    {
        "slug": "sherehe",
        "name": "Sherehe",
        "tagline": "The celebration spread",
        "description": "Our most booked package for weddings, graduations and corporate lunches. Two mains, live grill and dessert.",
        "price_per_head": 1450,
        "min_guests": 50,
        "menu_items": [
            "Nyama choma station",
            "Kuku paka",
            "Pilau ya biriyani",
            "Chapati",
            "Kachumbari & greens",
            "Mandazi bites",
            "Fresh juice",
        ],
        "inclusions": ["Chafing dishes", "Chef on site", "Crockery & cutlery", "Setup & clean-up"],
        "image_url": "/generated/f/package-sherehe.jpg",
        "is_featured": True,
        "sort_order": 2,
    },
    {
        "slug": "karamu",
        "name": "Karamu",
        "tagline": "A banquet to remember",
        "description": "Premium plated or buffet menu for weddings and gala dinners, with coastal seafood and a dessert table.",
        "price_per_head": 2200,
        "min_guests": 80,
        "menu_items": [
            "Samaki wa kupaka",
            "Slow-roast lamb",
            "Kuku paka",
            "Coconut rice & pilau",
            "Three salads",
            "Dessert table",
            "Juice bar",
        ],
        "inclusions": ["Fine china", "Uniformed waiters", "Head chef on site", "Menu cards", "Setup & clean-up"],
        "image_url": "/generated/f/package-karamu.jpg",
        "is_featured": False,
        "sort_order": 3,
    },
]

GALLERY = [
    ("/generated/d/gallery-01-buffet.jpg", "Stews on the fire before a Karen wedding", "wedding"),
    ("/generated/d/gallery-02-grill.jpg", "Live nyama choma station", "party"),
    ("/generated/d/gallery-03-canapes.jpg", "Canapés at a product launch", "corporate"),
    ("/generated/d/gallery-04-tent-dusk.jpg", "Garden reception at dusk", "wedding"),
    ("/generated/d/gallery-05-dessert.jpg", "Graduation dessert table", "party"),
    ("/generated/d/gallery-06-kitchen-crew.jpg", "Our kitchen crew at work", "corporate"),
    ("/generated/d/gallery-07-table-setting.jpg", "Karamu table setting", "wedding"),
    ("/generated/d/gallery-08-plating.jpg", "Plated service for 180 guests", "corporate"),
]

TESTIMONIALS = [
    {
        "quote": "We sent our guest list on Monday and had a full quote the same afternoon. The pilau was gone in twenty minutes.",
        "name": "Faith N.",
        "organisation": "Wedding, Limuru",
        "event_type": "wedding",
        "rating": 5,
    },
    {
        "quote": "Three hundred delegates, two days, zero late meals. Invoicing was clear and the team was spotless.",
        "name": "Daniel K.",
        "organisation": "Conference organiser, Westlands",
        "event_type": "corporate",
        "rating": 5,
    },
    {
        "quote": "They handled my father's memorial with real care. Everything was ready before the service ended.",
        "name": "Achieng O.",
        "organisation": "Family memorial, Kisumu",
        "event_type": "memorial",
        "rating": 5,
    },
]


def seed_catering(reset=False):
    """Insert demo packages, gallery and testimonials. With reset=True, replace them."""
    if reset:
        # Packages are upserted by slug (leads reference them); the rest is replaced.
        GalleryItem.query.delete()
        Testimonial.query.delete()

    for data in PACKAGES:
        existing = Package.query.filter_by(slug=data["slug"]).first()
        if existing is None:
            db.session.add(Package(**data))
        elif reset:
            for field, value in data.items():
                setattr(existing, field, value)
            existing.is_active = True

    if GalleryItem.query.count() == 0:
        for order, (url, caption, event_type) in enumerate(GALLERY, 1):
            db.session.add(GalleryItem(image_url=url, caption=caption, event_type=event_type, sort_order=order))

    if Testimonial.query.count() == 0:
        for order, data in enumerate(TESTIMONIALS, 1):
            db.session.add(Testimonial(**data, is_sample=True, sort_order=order))

    db.session.commit()
