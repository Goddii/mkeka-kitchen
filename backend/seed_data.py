"""Mkeka Kitchen — seed data.

Seeds the 10 signature Kenyan dishes, a few drinks, and the demo admin
account. Runs automatically on first launch (when the DB is empty) and
manually via POST /api/admin/seed.
"""
from models import Dish, User, db

# ---------------------------------------------------------------------------
# Palette (rotating accents per dish)
# ---------------------------------------------------------------------------
SAVANNA_GOLD = "#D4A017"
MAASAI_RED = "#C41E3A"
TEAL_OCEAN = "#008080"
TERRACOTTA = "#E2725B"
MATOKE_GREEN = "#7CB342"
SUNSET_ORANGE = "#FF6B35"
EARTH_BROWN = "#8D6E63"
LAKE_BLUE = "#1976D2"
BAOBAB_PURPLE = "#6A1B9A"
CHAPATI_WHEAT = "#F5DEB3"

DISHE = {
    "nyama": {
        "rank": 1,
        "name": "Nyama Choma",
        "subtitle": "With Kachumbari",
        "description": "Slow-grilled goat meat over charcoal, charred on the outside and meltingly tender inside. Served with a fresh kachumbari of tomato, onion and lime.",
        "ingredients": "Goat meat, Onions, Tomatoes, Coriander, Lime, Garlic, Chili, Salt & pepper",
        "price": 850,
        "rating": 4.9,
        "chef_name": "Chef Wanjiku",
        "chef_bio": "Karibu! I have been perfecting nyama choma over makaa for fifteen years. My secret is a slow fire and a generous basting of garlic-lime mchuzi. Hakuna kitu kama choma ya kizazi hiki!",
        "image_url": "/dishes/nyama-choma.jpg",
        "chef_venue": "Ngong Road Grill",
        "accent_color": SAVANNA_GOLD,
        "category": "main",
        "likes": 1842,
    },
    "ugali": {
        "rank": 7,
        "name": "Ugali & Sukuma Wiki",
        "subtitle": "The People's Plate",
        "description": "Soft, smooth white maize meal with sukuma wiki wilted in butter, tomatoes and onions. Comfort food from the heart of Kenya.",
        "ingredients": "White maize meal, Collard greens, Tomatoes, Onions, Butter, Cooking oil",
        "price": 350,
        "rating": 4.6,
        "chef_name": "Chef Otieno",
        "chef_bio": "From the shores of Lake Victoria to your table — my ugali is soft and never crumbly. The sukuma is wilted in butter with vitunguu and tomato. Simple food, done properly.",
        "image_url": "/dishes/ugali-sukuma.jpg",
        "chef_venue": "Dunga Hill Kona",
        "accent_color": MATOKE_GREEN,
        "category": "main",
        "likes": 962,
    },
    "pilau": {
        "rank": 3,
        "name": "Pilau ya Biriyani",
        "subtitle": "Swahili Spiced Rice",
        "description": "Fragrant basmati rice tossed with beef, whole spices and rich stock. A coastal classic that smells like Mombasa's old town.",
        "ingredients": "Basmati rice, Beef chunks, Pilau masala, Cinnamon, Cardamom, Cloves, Onions, Garlic & ginger, Beef stock",
        "price": 650,
        "rating": 4.8,
        "chef_name": "Chef Amina",
        "chef_bio": "Swahili spice is my heritage. I toast pilau masala whole — cardamom, cinnamon, cloves — before every batch, just as my bibi taught me in Mombasa. Pika na upendo!",
        "image_url": "/generated/b/pilau-biriyani-640.webp",
        "chef_venue": "Mombasa Old Town",
        "accent_color": TERRACOTTA,
        "category": "main",
        "likes": 1431,
    },
    "githeri": {
        "rank": 6,
        "name": "Githeri Deluxe",
        "subtitle": "Maize & Bean Stew",
        "description": "The food of our grandmothers, upgraded: slow-cooked maize and beans with smoked beef, ripe avocado and a squeeze of lime.",
        "ingredients": "Maize, Red beans, Smoked beef, Avocado, Onions, Tomatoes, Lime, Coriander",
        "price": 450,
        "rating": 4.5,
        "chef_name": "Chef Kamau",
        "chef_bio": "Githeri ni chakula cha bibi zetu, na mimi naiheshimu. My deluxe version gets smoked beef, ripe avocado and a splash of lime. Chakula cha jiko la zamani, with a modern twist.",
        "image_url": "/generated/b/githeri-deluxe-640.webp",
        "chef_venue": "Mathare Mama's Kitchen",
        "accent_color": MAASAI_RED,
        "category": "main",
        "likes": 778,
    },
    "mutura": {
        "rank": 5,
        "name": "Mutura Platter",
        "subtitle": "Grilled Stuffed Sausage",
        "description": "Charcoal-grilled spiced blood sausage, smoky outside and juicy inside, served with a fiery kachumbari ya pilipili. A Nairobi street legend.",
        "ingredients": "Beef blood sausage, Goat tripe, Onions, Chili, Kachumbari, Lime",
        "price": 550,
        "rating": 4.7,
        "chef_name": "Chef Njoro",
        "chef_bio": "Nimekuwa nikichoma mutura along Ngong Road for a decade. Spiced and juicy, charred to perfection, served with kachumbari that bites back. Inauma, but tamu!",
        "image_url": "/dishes/mutura-platter.jpg",
        "chef_venue": "River Road Nights",
        "accent_color": EARTH_BROWN,
        "category": "main",
        "likes": 1105,
    },
    "samaki": {
        "rank": 4,
        "name": "Samaki wa Kupaka",
        "subtitle": "Coconut Curry Fish",
        "description": "Fresh tilapia simmered in rich coconut (madafu) sauce with tamarind and chili, served with hot chapati straight off the jiko.",
        "ingredients": "Whole tilapia, Coconut milk, Tamarind, Chili, Garlic, Ginger, Chapati",
        "price": 950,
        "rating": 4.8,
        "chef_name": "Chef Zawadi",
        "chef_bio": "Coastal coconut mastery, baharini kweli. The fish is simmered slowly in madafu sauce with tamarind and pili pili until it falls apart. Serve with chapati and you'll dream of Mombasa.",
        "image_url": "/generated/b/samaki-kupaka-640.webp",
        "chef_venue": "Jumba la Madafu",
        "accent_color": TEAL_OCEAN,
        "category": "main",
        "likes": 1287,
    },
    "mukimo": {
        "rank": 8,
        "name": "Mukimo",
        "subtitle": "Mashed Greens & Maize",
        "description": "Central Kenya soul food — maize, green peas and Irish potatoes pounded with butter and spinach until creamy. Best with a rich beef stew.",
        "ingredients": "Irish potatoes, Maize, Green peas, Spinach, Butter, Spring onions",
        "price": 400,
        "rating": 4.5,
        "chef_name": "Chef Mwangi",
        "chef_bio": "Ndimu wa Central Kenya. I pound green peas, maize and potatoes with butter and a handful of spinach until it is silky smooth. Pair it with beef stew and utanishukuru later.",
        "image_url": "/dishes/mukimo.jpg",
        "chef_venue": "Central Njoro Farm Table",
        "accent_color": LAKE_BLUE,
        "category": "main",
        "likes": 654,
    },
    "chapati": {
        "rank": 9,
        "name": "Chapati & Ndengu",
        "subtitle": "Soft Chapati + Green Gram Stew",
        "description": "Flaky, golden, layers-thin chapati rolled by hand, dunked into slow-cooked green gram stew with coconut. Kisumu comfort at its finest.",
        "ingredients": "Wheat flour, Green grams (ndengu), Coconut milk, Onions, Tomatoes, Curry powder",
        "price": 380,
        "rating": 4.6,
        "chef_name": "Chef Akinyi",
        "chef_bio": "My chapati ni tambi tamu — flaky, golden and rolled by hand, never by machine. The ndengu stew is slow-cooked with coconut, the way mama taught me in Kisumu.",
        "image_url": "/dishes/chapati-ndengu.jpg",
        "chef_venue": "Kisumu Kona Café",
        "accent_color": CHAPATI_WHEAT,
        "category": "main",
        "likes": 830,
    },
    "mandazi": {
        "rank": 10,
        "name": "Mandazi & Chai",
        "subtitle": "Cardamom Doughnuts + Masala Tea",
        "description": "Cardamom-scented mandazi, crisp outside and pillowy inside, with a steaming cup of spiced masala chai. The perfect Kenyan breakfast.",
        "ingredients": "Wheat flour, Cardamom, Coconut milk, Sugar, Yeast, Black tea, Milk, Ginger",
        "price": 250,
        "rating": 4.4,
        "chef_name": "Chef Hassan",
        "chef_bio": "Breakfast is my stage. Cardamom-scented mandazi, crisp outside and pillowy inside, dunked into spiced masala chai. Asubuhi njema huanza hapa!",
        "image_url": "/dishes/mandazi-chai.jpg",
        "chef_venue": "Makuti Breakfast Corner",
        "accent_color": SUNSET_ORANGE,
        "category": "snack",
        "likes": 720,
    },
    "kuku": {
        "rank": 2,
        "name": "Kuku Paka",
        "subtitle": "Chicken in Coconut Curry",
        "description": "Tender chicken braised low and slow in coconut cream perfumed with curry leaves, ginger and garlic. A family recipe generations old.",
        "ingredients": "Whole chicken, Coconut milk, Curry leaves, Ginger, Garlic, Onions, Tomatoes",
        "price": 780,
        "rating": 4.8,
        "chef_name": "Chef Wambui",
        "chef_bio": "I marry Kenyan chicken with coastal coconut in a sauce perfumed with curry leaves and ginger. The kuku is braised low and slow until it falls off the bone. Mapishi ya familia, vizazi vingi.",
        "image_url": "/dishes/kuku-paka.jpg",
        "chef_venue": "Malindi Beach Kitchen",
        "accent_color": BAOBAB_PURPLE,
        "category": "main",
        "likes": 1564,
    },
    # --- Drinks (category "drink") --------------------------------------
    "mango": {
        "rank": 0,
        "name": "Mango & Passion Juice",
        "subtitle": "Freshly Pressed",
        "description": "Ripe Kenyan mangoes pressed with passion fruit and a whisper of lime. No sugar, no shortcuts — just fruit.",
        "ingredients": "Mangoes, Passion fruit, Lime, Mint",
        "price": 300,
        "rating": 4.6,
        "chef_name": "Chef Zawadi",
        "chef_bio": "We press our juices to order. Mango from the coast, passion fruit from the highlands — blended fresh, the only way.",
        "image_url": "/generated/b/mango-juice-640.webp",
        "chef_venue": "Kitui Fruit Stand",
        "accent_color": SUNSET_ORANGE,
        "category": "drink",
        "likes": 411,
    },
    "dawa": {
        "rank": 0,
        "name": "Dawa ya Tangawizi",
        "subtitle": "Ginger & Honey Tonic",
        "description": "The legendary Kenyan dawa — fresh ginger, lemon and honey over hot water. A wellness shot and a party favourite.",
        "ingredients": "Fresh ginger, Lemon, Honey, Hot water",
        "price": 250,
        "rating": 4.7,
        "chef_name": "Chef Hassan",
        "chef_bio": "Dawa means medicine, and this one cures everything — hangovers, colds and bad days. Ginger, lemon, honey, done.",
        "image_url": "/dishes/dawa-tangawizi.jpg",
        "chef_venue": "Mama Ngina Tonic Bar",
        "accent_color": MATOKE_GREEN,
        "category": "drink",
        "likes": 388,
    },
    "chai": {
        "rank": 0,
        "name": "Chai ya Masala",
        "subtitle": "Spiced Milk Tea",
        "description": "Strong black tea brewed with ginger, cardamom and creamy milk. Served steaming hot, the Kenyan way.",
        "ingredients": "Black tea, Milk, Ginger, Cardamom, Sugar",
        "price": 150,
        "rating": 4.5,
        "chef_name": "Chef Hassan",
        "chef_bio": "Masala chai is a ritual. I brew it strong, spice it boldly and serve it hot enough to wake you up. Chai iko tayari!",
        "image_url": "/generated/b/chai-masala-640.webp",
        "chef_venue": "Tea House, Jogoo Road",
        "accent_color": EARTH_BROWN,
        "category": "drink",
        "likes": 502,
    },
}

# Seeded photos replaced by generated artwork. Applied to existing databases only
# where the dish still uses the old seeded path, so admin-chosen images are kept.
IMAGE_UPGRADES = {
    f"/dishes/{slug}.jpg": f"/generated/b/{slug}-640.webp"
    for slug in ("pilau-biriyani", "githeri-deluxe", "samaki-kupaka", "mango-juice", "chai-masala")
}

DEMO_ADMIN_PHONE = "254700000000"
DEMO_ADMIN_PASSWORD = "admin123"
ADMIN_NAME = "Mkeka Admin"


def _admin_credentials(config):
    """Demo credentials in demo mode, otherwise ADMIN_PHONE/ADMIN_PASSWORD from env (or none)."""
    if config.get("DEMO_MODE"):
        return DEMO_ADMIN_PHONE, DEMO_ADMIN_PASSWORD
    phone, password = config.get("ADMIN_PHONE"), config.get("ADMIN_PASSWORD")
    if phone and password:
        return phone, password
    return None, None


def seed_if_empty(config):
    """Seed demo dishes, catering content and an admin user when the database is empty."""
    from demo_data import revoke_demo_admin
    from seed_catering import seed_catering
    from validation import normalize_phone

    if Dish.query.count() == 0:
        for data in DISHE.values():
            db.session.add(Dish(**data))

    seed_catering()

    for old, new in IMAGE_UPGRADES.items():
        Dish.query.filter_by(image_url=old).update({Dish.image_url: new})

    if not config.get("DEMO_MODE"):
        revoke_demo_admin(DEMO_ADMIN_PHONE, DEMO_ADMIN_PASSWORD)

    phone, password = _admin_credentials(config)
    if phone and not User.query.filter_by(is_admin=True).first():
        admin = User(phone=normalize_phone(phone) or phone, name=ADMIN_NAME, is_admin=True)
        admin.set_password(password)
        db.session.add(admin)

    db.session.commit()
