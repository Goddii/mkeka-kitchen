# 🍛 Mkeka Kitchen — Premium Kenyan Catering Web App

A full-stack food-ordering web app inspired by glassmorphism kitchen UIs: a floating
dish hero with bold typography, a bottom dish carousel, chef info cards, guest
checkout with a simulated M-Pesa STK push, WhatsApp order summaries, and a custom
React admin panel.

**Currency:** Kenyan Shillings (KES) · **Payment:** M-Pesa (placeholder STK push) ·
**Stack:** React 18 (Vite, JavaScript) + Tailwind + Framer Motion · Flask + SQLAlchemy + JWT

---

## ✨ Features

- **Hero experience** — floating dish plate, `#1 Most loved dish` badge, two-line
  staggered dish name, "Play video" + "Order food" buttons, morphing accent blob
  behind the plate that re-colors per dish.
- **10 seeded Kenyan dishes** (Nyama Choma, Pilau ya Biriyani, Samaki wa Kupaka,
  Kuku Paka, Mutura Platter, Githeri Deluxe, Ugali & Sukuma, Mukimo, Chapati &
  Ndengu, Mandazi & Chai) + 3 drinks, with chefs, ratings, likes and Swahili/English bios.
- **Dish carousel** — active dish as a white pill, others as circles; auto-rotates
  every 7s (pauses on hover); left-edge vertical pagination dots.
- **Info card** — Overview / Ingredients tabs with cross-fade, rating pill, chef
  block, like/dislike (likes persist to the API).
- **Cart & checkout** — slide-out cart drawer, 4-step checkout (Delivery → Review →
  M-Pesa → Done). Guest checkout with `+254` phone validation. Event date + special
  notes for catering. Prices are recomputed **server-side**.
- **M-Pesa placeholder** — realistic STK push simulation with a generated
  transaction reference, stored on the order.
- **WhatsApp integration** — structured order summary (`*Mkeka Kitchen Order #12* …`),
  deep links for mobile (`whatsapp://`) and desktop (`web.whatsapp.com`), plus a
  "Copy summary" fallback.
- **Admin panel** (`/admin`) — dashboard stats, dish CRUD with accent-color picker
  and image preview, order management with status flow
  `pending → paid → preparing → delivered`, and a "Reset demo data" re-seed button.
- **Design system** — low-chrome, poster-on-the-wall theme: pure white cards with
  a soft shadow only (`bg-white`, `shadow-[0_12px_32px_rgba(0,0,0,0.08)]`, no border,
  no blur) over a real bright kitchen photo (`public/kitchen.jpg`). Dark charcoal ink
  text (`#26262b`), warm off-white wall (`#f4f3f1`), the 10 rotating Kenyan accent
  colors used only as small badge fills + a faint background blob, Framer Motion
  throughout, lazy images, `React.memo` carousel items, gzip-compressed API.

---

## 🚀 Quick start

### 1. Backend (Flask)

```bash
cd backend
python3 -m venv .venv
.venv/bin/pip install -r requirements.txt
cp .env .env.example      # already has sane dev defaults
.venv/bin/python app.py   # serves on http://localhost:5001
```

On first run the database is created and seeded automatically (13 dishes + admin user).
> Port **5001** is used to avoid clashes with other local services; the Vite dev
> proxy forwards `/api` to it.

### 2. Frontend (Vite + React)

```bash
cd frontend
npm install
npm run dev               # http://localhost:5173
```

Open http://localhost:5173 — the `/api` proxy talks to Flask, so no CORS config needed.

### 3. Demo admin credentials

| Role  | Phone            | Password   |
| ----- | ---------------- | ---------- |
| Admin | `+254 700 000 000` | `admin123` |

Admin panel: http://localhost:5173/admin

---

## 🧪 Verify the API

```bash
curl http://localhost:5001/api/health
curl http://localhost:5001/api/dishes?category=main
curl -X POST http://localhost:5001/api/auth/login \
  -H 'Content-Type: application/json' \
  -d '{"phone":"0700000000","password":"admin123"}'
```

---

## 📦 Project structure

```
.
├── backend/                 # Flask API
│   ├── app.py               # app factory, CORS, gzip, seeding
│   ├── config.py            # env config (SQLite default / Postgres override)
│   ├── models.py            # User, Dish, Order
│   ├── seed_data.py         # 13 dishes + admin user
│   └── routes/
│       ├── auth.py          # register / login (+254 validation)
│       ├── dishes.py        # listing, detail, like
│       ├── orders.py        # create (guest ok), payment, WhatsApp summary
│       └── admin.py         # stats, dish CRUD, order mgmt, reseed
├── frontend/                # Vite + React app (pure JavaScript)
│   ├── public/dishes/       # real food photos (JPEG, fetched from Unsplash)
│   ├── scripts/fetch_dish_photos.py
│   └── src/
│       ├── components/      # Hero, InfoCard, DishCarousel, CartDrawer,
│       │                    # CheckoutModal, WhatsAppButton, BottomNav, ...
│       ├── context/         # AuthContext, CartContext
│       ├── hooks/           # useDishes, useCart, useAuth
│       └── pages/           # Home, Menu, OrderSuccess, Login, Admin
├── .env.example
└── README.md
```

---

## 🔌 API reference

| Method | Endpoint                          | Auth   | Description                              |
| ------ | --------------------------------- | ------ | ---------------------------------------- |
| POST   | `/api/auth/register`              | —      | Create account (phone, name, password)   |
| POST   | `/api/auth/login`                 | —      | Login → JWT                              |
| GET    | `/api/dishes?category=&search=`   | —      | List dishes with filters                 |
| GET    | `/api/dishes/<id>`                | —      | Dish detail                              |
| POST   | `/api/dishes/<id>/like`           | —      | Bump likes                               |
| POST   | `/api/orders`                     | JWT*   | Create order (guest OK; server prices)   |
| GET    | `/api/orders`                     | JWT    | Own order history                        |
| GET    | `/api/orders/<id>`                | JWT*   | Order detail (owner/admin)               |
| POST   | `/api/orders/<id>/payment`        | JWT*   | Confirm M-Pesa payment (placeholder)     |
| POST   | `/api/orders/<id>/whatsapp`       | JWT*   | Build WhatsApp summary + deep links      |
| GET    | `/api/admin/stats`                | Admin  | Dashboard stats                          |
| GET    | `/api/admin/dishes`               | Admin  | All dishes                               |
| POST   | `/api/admin/dishes`               | Admin  | Create dish                              |
| PUT    | `/api/admin/dishes/<id>`          | Admin  | Update dish                              |
| DELETE | `/api/admin/dishes/<id>`          | Admin  | Delete dish                              |
| GET    | `/api/admin/orders?status=&date=` | Admin  | All orders, filterable                   |
| PUT    | `/api/admin/orders/<id>`          | Admin  | Update order status                      |
| POST   | `/api/admin/seed`                 | Admin  | Reset demo dishes                        |

`JWT*` = optional — guests can place orders without an account.

---

## 🖼️ Images & configuration

- **Kitchen background** — set in `frontend/src/index.css` (`--kitchen-bg`); the
  bundled photo lives at `frontend/public/kitchen.jpg`. Swap in your own photo URL.
- **Dish images** — real food photos (JPEG) live in `frontend/public/dishes/`
  (re-fetch with `python3 frontend/scripts/fetch_dish_photos.py`). The DB stores
  `image_url`, so migrating to a CDN later is a config change, not a code change.
  Change photos from the admin panel by pasting an image URL.
- **WhatsApp number** — `BUSINESS_WHATSAPP` in `backend/.env`.

## 🚢 Going to production

1. Set `DATABASE_URL` to PostgreSQL in `backend/.env`.
2. Change `SECRET_KEY` / `JWT_SECRET_KEY` and `BUSINESS_WHATSAPP`.
3. Build the frontend (`npm run build`) and serve `frontend/dist` from any static
   host; point `VITE_API_URL` at your Flask deployment (gunicorn suggested).
4. Replace the M-Pesa placeholder with the real Safaricom Daraja STK Push flow —
   the `Order.mpesa_transaction_id` / status model is already in place.
5. `flask db init/migrate/upgrade` (Flask-Migrate is installed) once the schema evolves.
