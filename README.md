# Mkeka Kitchen: Kenyan Catering Website & Booking Platform

A full-stack catering site that turns visitors into priced, structured event bookings. Clients build a quote in about two minutes and see an instant estimate. The caterer works every lead from one admin pipeline.

> **Demo project.** Mkeka Kitchen is a fictional business. Reviews, figures and images are sample content.

**Stack:** React 18 (Vite) · Tailwind · Framer Motion · Flask · SQLAlchemy · JWT · PostgreSQL/SQLite
**Currency:** KES · **Payments:** M-Pesa (simulated STK push; Daraja integration planned)

Product docs: [PRD](docs/PRD.md) · [Gap analysis](docs/GAP-ANALYSIS.md) · [Image brief](docs/IMAGE-PROMPTS.md)

---

## Features

**For clients**
- **Hero stage:** rotating signature dishes with an editorial title, chef card and dish selector
- **Quote builder** (`/plan`): event type, date, venue, guests, service style, package and extras, with a **live server-side estimate**, a date-availability check and a 50% deposit figure. On submit it creates a lead with a reference (e.g. `MK-2026-0001`) and a pre-filled WhatsApp message
- **Packages** with per-guest pricing (Kawaida, Sherehe, Karamu)
- **Services, how it works, gallery** (filter and lightbox), **testimonials, FAQ, contact form**
- **Platter ordering:** menu, cart and 4-step checkout with simulated M-Pesa and a WhatsApp summary; guests can reopen their order page using their phone number

**For the caterer** (`/admin`)
- **Leads pipeline:** `new → contacted → quoted → deposit_paid → confirmed → completed / lost`, with internal notes and one-click WhatsApp or call
- **Events calendar:** month view of booked and pending events
- Dashboard (pipeline value, new requests, upcoming events), dish CRUD, order status flow
- REST endpoints for packages, gallery and testimonials CRUD

**Production hardening**
- Refuses to start in production with default secrets, SQLite or wildcard CORS
- Rate limits on login, registration, orders, leads, contact and likes
- Server-side validation with length and quantity caps; prices are always computed on the server
- Demo admin and "reset demo data" only when `DEMO_MODE=true`. In demo mode, visitor submissions are deleted after 24 hours and every form shows a "use sample details" notice, because the demo admin login is public. Turning demo mode off revokes the demo admin
- Security headers (API and Vercel), code-split routes, error boundary, reduced-motion support

---

## Quick start

### Backend (Flask, port 5001)

```bash
cd backend
python3 -m venv .venv
.venv/bin/pip install -r requirements-dev.txt
.venv/bin/python app.py
```

The database is created and seeded on first run: 13 dishes, 3 packages, gallery, testimonials and the demo admin.

### Frontend (Vite, port 5173)

```bash
cd frontend
npm install
npm run dev
```

Vite proxies `/api` to Flask, so no CORS setup is needed locally.

### Demo admin

| Phone | Password |
|-------|----------|
| `0700 000 000` | `admin123` |

---

## Tests

```bash
cd backend && .venv/bin/python -m pytest --cov=.   # 55 tests, ~94% coverage
cd frontend && npm test                             # 15 tests
```

CI (`.github/workflows/ci.yml`) runs both suites and the production build on every push.

---

## Deploying

| Part | Host | Config |
|------|------|--------|
| API | Render (free) | `render.yaml` (gunicorn `wsgi:app`) |
| Database | Neon or Supabase Postgres | `DATABASE_URL` |
| Frontend | Vercel | `frontend/vercel.json` (SPA rewrites, CSP, caching) |

1. Create a Postgres database and copy its URL.
2. On Render, create a Blueprint from this repo. Set `DATABASE_URL`, and set `CORS_ORIGINS` to the Vercel URL.
3. On Vercel, import the repo with root `frontend/`. Set `VITE_API_URL=https://<render-app>.onrender.com/api`.
4. If the API is not on `*.onrender.com`, update `connect-src` in `frontend/vercel.json`.
5. Replace the placeholder domain in `public/robots.txt` and `public/sitemap.xml`.
6. For a real client: set `DEMO_MODE=false`, `ADMIN_PHONE`/`ADMIN_PASSWORD`, and `VITE_DEMO_MODE=false`. Preferably start from a fresh database.
7. Rate limits use in-memory storage, so keep one gunicorn worker, or set `RATELIMIT_STORAGE_URI` to Redis before scaling out.

See `.env.example` for every variable.

---

## API reference

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/api/catering/config` | — | Event types, service styles, add-ons, zones, deposit % |
| GET | `/api/packages` | — | Active packages |
| POST | `/api/quotes/estimate` | — | Itemised estimate |
| GET | `/api/availability?date=` | — | Whether a date can take another event |
| POST | `/api/leads` | — | Create event quote request |
| POST | `/api/contact` | — | Contact message |
| GET | `/api/gallery?event_type=` · `/api/testimonials` | — | Public content |
| POST | `/api/auth/register` · `/api/auth/login` | — | Phone + password auth → JWT |
| GET | `/api/dishes?category=&search=` · `/api/dishes/<id>` | — | Menu |
| POST/DELETE | `/api/dishes/<id>/like` | — | Like / unlike |
| POST | `/api/orders` | JWT* | Platter order (server-priced) |
| GET | `/api/orders/<id>?phone=` | JWT* | Order detail (owner, admin, or guest with phone) |
| POST | `/api/orders/<id>/payment` · `/whatsapp` | JWT* | Simulated M-Pesa · WhatsApp summary |
| GET/PUT | `/api/admin/leads[/<id>]` | Admin | Leads pipeline |
| GET | `/api/admin/events?month=YYYY-MM` · `/api/admin/catering-stats` | Admin | Calendar · dashboard |
| CRUD | `/api/admin/packages` · `/gallery` · `/testimonials` · `/dishes` | Admin | Content management |
| GET/PUT | `/api/admin/orders` · `/api/admin/stats` | Admin | Orders |
| POST | `/api/admin/seed` | Admin | Reset demo data (demo mode only) |

`JWT*` = optional; guests can use these endpoints without an account.

---

## Project structure

```
backend/
  app.py, wsgi.py          app factory · gunicorn entry
  config.py                env config + production safety checks
  catering_config.py       event types, add-ons, zones, deposit rules
  pricing.py               quote estimator (single source of truth)
  validation.py            input validation helpers
  models.py                User, Dish, Order, Package, Lead, GalleryItem, Testimonial
  routes/                  auth, dishes, orders, catering, admin, admin_catering
  tests/                   pytest suite
frontend/src/
  pages/                   Home, PlanEvent, Menu, OrderSuccess, Login, Admin (+ admin/ tabs)
  components/landing/      sections below the hero
  components/plan/         quote builder steps, validation, estimate hook
  content/catering.js      marketing copy
docs/                      PRD, gap analysis, image brief
```
