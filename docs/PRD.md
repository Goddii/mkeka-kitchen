# Mkeka Kitchen: Product Requirements Document

**Product:** Mkeka Kitchen, a catering website and booking platform for Kenyan caterers
**Status:** Draft v1.0 (2026-09-23)
**Owner:** _(your name)_
**Purpose of this build:** a portfolio piece and a live demo to show catering businesses how a purpose-built website turns inquiries into paid events.

---

## 1. Summary

Most Kenyan caterers sell through WhatsApp, phone calls and Instagram DMs. Every inquiry starts the same way: "How much per head? Are you free on the 14th? What's on the menu?" The caterer answers by hand, often hours later. By then many clients have already asked two other caterers.

Mkeka Kitchen is a website that answers these questions before the client asks them. It shows the food and past events so clients trust the caterer. It lets a client build an event quote in under two minutes, with an instant price estimate. It collects a deposit through M-Pesa. The caterer then works every lead, event and order from one dashboard.

The existing codebase already covers the showcase and single-order parts: a hero stage for dishes, a menu, a cart, a checkout with simulated M-Pesa, WhatsApp handoff and an admin panel. This PRD defines what is needed to turn it into a complete catering product.

---

## 2. The problem (the caterer's view)

| # | Pain | What it costs the business |
|---|------|------|
| P1 | Inquiries arrive on WhatsApp, calls and DMs with missing details (date, guest count, venue, budget) | Several messages back and forth before a quote can be given, and slow replies lose the client |
| P2 | The same questions are asked every time: price per head, minimum guests, deposit, service area | Hours each week spent typing the same answers |
| P3 | No proof of quality beyond an Instagram grid | Corporate and wedding clients want packages, a portfolio, reviews and hygiene credentials before they commit |
| P4 | Deposits are tracked from M-Pesa SMS messages and memory | Missed payments, disputes and double-booked dates |
| P5 | Small recurring orders (office lunches, platters, family events) are hard to capture | Revenue between big events is lost |
| P6 | No view of the pipeline | The owner cannot see how many leads are open, what is booked, or what revenue is coming |

## 3. The solution in one line per pain

| Pain | Mkeka Kitchen answer |
|------|------|
| P1 | A **quote builder** that requires event type, date, guests, venue, service style and package, then produces a structured lead |
| P2 | **Packages with per-head pricing**, an **instant estimate**, and a **FAQ** |
| P3 | **Gallery of past events**, **testimonials**, **trust bar** (events catered, guests served, rating) and **credentials** (county health licence, food-handler certificates) |
| P4 | **M-Pesa deposit** (Daraja STK Push) linked to each booking, plus an **events calendar** that blocks booked dates |
| P5 | The existing **menu, cart and platter checkout**, and a **meal-plan** inquiry type for offices |
| P6 | An **admin dashboard** with a lead pipeline, events calendar, revenue and order status |

---

## 4. Users

| Persona | Who | What they need from the site |
|---------|-----|------|
| **Wanjiru, the event planner** (primary) | Planning a wedding, ruracio, graduation or birthday for 50 to 500 guests | See food and past events, understand the price per head, check the date is free, send details once, pay a deposit |
| **Brian, the office admin** | Books conference lunches and staff meals for 20 to 200 people | Quick corporate quote, an invoice or KRA PIN on request, reliable delivery times, repeat bookings |
| **Mama Achieng, the family host** | Hosting a memorial, church function or family gathering at short notice | Simple packages, clear minimums, WhatsApp contact, M-Pesa payment |
| **Diner / small order** | Wants a platter or a few dishes delivered | Browse the menu, add to cart, pay with M-Pesa (already built) |
| **The caterer (admin)** | Owner or manager of the catering business | One place for leads, bookings, deposits, menu, packages and gallery, with notifications on new leads |

---

## 5. Goals and success metrics

**Business goals for a caterer who adopts the product.** These are targets to pitch, not measured results.

| Goal | Metric | Target |
|------|--------|--------|
| Faster quotes | Time from inquiry to first price | Instant estimate on site; caterer confirms within 2 hours |
| Complete inquiries | Share of leads that include date, guests, venue and event type | 100% (required fields) |
| More conversions | Leads that pay a deposit | Tracked in the dashboard from day one |
| Less repetitive admin | Repeated pricing and availability questions on WhatsApp | Visibly lower, because packages, FAQ and the estimate answer them |
| Trust | Visitors who view the gallery or packages before inquiring | Tracked with analytics |

**Portfolio goals:**

- Deployed on a public URL with seeded demo data and a demo admin login
- Lighthouse 90+ for Performance, Accessibility, Best Practices and SEO on the home page (mobile)
- A 60 to 90 second walkthrough video: hero, quote builder, M-Pesa deposit, admin pipeline
- Clean repo: git history, README with screenshots, tests, CI

---

## 6. Scope

### 6.1 Already built (keep and polish)

- Home "stage": rotating featured dishes, editorial title, info card with chef and ingredients, dish selector, auto-rotation
- Menu page with categories and search
- Cart drawer and 4-step checkout (Delivery, Review, M-Pesa simulated, Done) with event date and notes
- WhatsApp order summary with deep links
- Phone and password auth (Kenyan number validation), guest checkout
- Admin: stats, dish CRUD, order status flow, demo reseed
- Flask API with server-side price calculation

### 6.2 P0: needed for the portfolio and demo release

| ID | Feature | Requirements |
|----|---------|------|
| F1 | **Landing sections below the hero** | The home page keeps the stage as its first screen, then scrolls through: trust bar, services, "How it works" (3 steps), packages teaser, gallery strip, testimonials, final call to action. Two primary CTAs appear everywhere: **Plan my event** and **Order platters** |
| F2 | **Services / event types** | Cards or pages for Weddings & Ruracio, Corporate & Conferences, Private Parties & Graduations, Memorials & Church Events, Office Meal Plans. Each has an image, a short description, typical guest range, suggested package and a CTA that pre-fills the quote builder |
| F3 | **Packages** | 3 tiers (e.g. *Kawaida*, *Sherehe*, *Karamu*) with price per head in KES, minimum guests, included dishes (linked to the Dish table), service style and what is included (serving staff, chafing dishes, cutlery). Managed from admin |
| F4 | **Quote builder** (`/plan`) | Multi-step form: event type, then date plus venue/area, then guest count plus service style (buffet, plated, packed, cocktail), then package plus optional dish swaps, then add-ons (waiters, tents, chairs, décor, drinks, cake), then contact details. Shows a **live estimate** throughout (per head × guests + add-ons + transport by zone). On submit it saves a Lead, shows a confirmation with a reference number, and offers **Send on WhatsApp** with a pre-filled summary. Validates Kenyan phone numbers, rejects dates in the past, and enforces package minimums |
| F5 | **Gallery** | Grid of past events filterable by event type, with a lightbox. Managed from admin (image URL, caption, event type, order) |
| F6 | **Testimonials** | Quote, client name/organisation, event type, rating. Managed from admin. Demo data is clearly marked as sample |
| F7 | **About and trust** | Story, head chef, team, service area map/list, credentials (county health licence, food-handler certificates, KEBS where relevant), counts of events and guests served |
| F8 | **FAQ** | Deposit percentage, cancellation policy, minimum guests, service area and transport, dietary needs (halal, vegetarian, allergies), tasting sessions, lead time |
| F9 | **Contact** | Phone, WhatsApp, email, hours, service area, simple contact form (saved as a Lead of type "general") |
| F10 | **Admin: Leads pipeline** | List and detail views; statuses `new → contacted → quoted → deposit_paid → confirmed → completed` plus `lost`; notes; filter by status, date and event type; one-click WhatsApp to the client |
| F11 | **Admin: Events calendar** | Month view of confirmed events and blocked dates. The quote builder warns when a date is fully booked (configurable events per day) |
| F12 | **Admin: Packages, Gallery, Testimonials, Settings** | CRUD for each. Settings hold business name, phone, WhatsApp, email, deposit %, transport zones, events-per-day limit |
| F13 | **SEO and sharing** | Per-page titles and descriptions, Open Graph/Twitter images, `schema.org` `FoodEstablishment`/`LocalBusiness` JSON-LD, sitemap.xml, robots.txt, a light `theme-color`, a real favicon |
| F14 | **Demo mode** | A visible "Demo site" note in the footer, a demo admin login shown on the login page, and a nightly reseed or a reseed button so the public demo stays clean |
| F15 | **Deployment** | Frontend on Vercel or Netlify; API on Render, Railway or Fly with gunicorn; Postgres (Neon or Supabase); env-based config; CI running lint and tests |

### 6.3 P1: makes it sellable to a real caterer

| ID | Feature | Notes |
|----|---------|-------|
| F16 | **M-Pesa Daraja STK Push** (sandbox, then production) | Deposit on a confirmed quote and payment for platter orders. Callback URL updates payment status. Replaces the simulation |
| F17 | **Notifications** | Email (e.g. Resend) and/or SMS (Africa's Talking) to the caterer on a new lead or payment; confirmation to the client |
| F18 | **Quote PDF / invoice** | Generated from a Lead with line items, deposit due, KRA PIN field and payment instructions |
| F19 | **Tasting session booking** | Slot picker for a paid or free tasting, linked to a Lead |
| F20 | **Guest order tracking** | Order status page reachable with order ID plus phone (today a guest loses the order page on refresh) |

### 6.4 P2: later

- Swahili/English toggle
- Client portal (view quote, pay balance, change guest count)
- Google reviews import
- Analytics dashboard (conversion funnel: visit → estimate → lead → deposit)
- Multi-tenant "white label" setup so one codebase serves several caterers

### 6.5 Out of scope

- Inventory and ingredient costing
- Staff scheduling and payroll
- Native mobile apps

---

## 7. Key user flows

**A. Plan an event (primary conversion)**
Home → *Plan my event* → quote builder (6 short steps, live estimate) → submit → confirmation with reference `MK-2026-0142` → *Send on WhatsApp* → the caterer sees the lead in admin → changes status to **quoted** → client pays the deposit via M-Pesa → status becomes **deposit_paid**, and the date appears on the events calendar.

**B. Order platters (existing)**
Home or Menu → add dishes → cart → checkout (delivery, review, M-Pesa) → success page → WhatsApp summary.

**C. Caterer's morning**
Admin → dashboard shows new leads, deposits received, and this week's events → open a lead → WhatsApp the client → set status → check the calendar.

---

## 8. Data model changes

Existing: `User`, `Dish`, `Order`.

New tables:

| Table | Key fields |
|-------|-----------|
| `Package` | name, tier, description, price_per_head, min_guests, service_styles, included_dish_ids, inclusions (JSON), image_url, is_active, sort_order |
| `Lead` | reference, type (event, general, meal_plan), event_type, event_date, venue, area/zone, guests, service_style, package_id, selected_dish_ids, add_ons (JSON), estimate_total, deposit_due, name, phone, email, organisation, notes, status, source, created_at, updated_at |
| `LeadNote` | lead_id, author_id, body, created_at |
| `Payment` | lead_id or order_id, method (mpesa), amount, checkout_request_id, receipt_number, status, raw_callback (JSON) |
| `GalleryItem` | image_url, caption, event_type, sort_order, is_published |
| `Testimonial` | quote, name, organisation, event_type, rating, is_sample, is_published |
| `BlockedDate` | date, reason |
| `Setting` | key, value (business info, deposit %, zones and transport fees, events-per-day) |
| `AddOn` | name, unit (per guest, flat), price, is_active |

---

## 9. Non-functional requirements

| Area | Requirement |
|------|-------------|
| Performance | LCP under 2.5 s on 4G mobile; images served as AVIF/WebP with `srcset`; routes code-split (admin not in the public bundle); JS under 200 KB gzip on first load |
| Accessibility | WCAG 2.2 AA: keyboard-navigable carousel and dialogs, focus trap in modals, visible focus rings, alt text on every food image, reduced-motion support (already present) |
| Security | No default secrets in production (fail at startup if missing); demo admin disabled or read-only in production; CORS limited to the frontend origin; rate limits on login, lead submission, likes and orders; server-side validation with length limits and quantity caps; `/admin/seed` only when `DEMO_MODE=true`; M-Pesa callback verified |
| Reliability | Postgres in production; migrations via Flask-Migrate (replacing the ad-hoc `_migrate_schema`); health check endpoint (exists) |
| Privacy | Kenya Data Protection Act 2019: privacy notice on forms, collect only what the quote needs, admin-only access to leads |
| Quality | Unit and integration tests for pricing, estimate, auth and lead flow; E2E for "plan an event" and "order platters"; 80% backend coverage |
| Content | All demo photos are original (AI-generated or licensed); no assets copied from the design reference video |

---

## 10. Design direction

- Keep the existing "art-directed stage" hero, which is the portfolio signature. Give it **original assets** (see `docs/IMAGE-PROMPTS.md`): a generated kitchen background and top-down plate cut-outs, replacing the frame taken from the reference video and the mixed Flickr/Unsplash photos.
- Neutral warm off-white base, charcoal type, and one accent per dish used sparingly (rating badge, active states).
- A woven **mkeka** texture as the brand motif (section dividers, footer, package cards). *Mkeka* means woven mat in Swahili.
- Below the hero, use calmer editorial sections with generous whitespace. Avoid generic card grids.
- Tone of copy: warm and confident, with light Swahili (*Karibu*, *Asante*, *Sherehe*) and English as the main language.

---

## 11. Milestones

| Phase | Output | Rough effort |
|-------|--------|------|
| M0 Housekeeping | git init, remove unused assets, env hardening, test setup, CI | 0.5 day |
| M1 Assets | Generated images placed, optimised (AVIF/WebP), hero plates cut out | 1 day (after images arrive) |
| M2 Hero polish | Finish reference-fidelity items in `docs/GAP-ANALYSIS.md` §1 | 1 day |
| M3 Catering core | Packages, quote builder with estimate, Lead model/API, admin leads pipeline | 3 days |
| M4 Trust content | Services, gallery, testimonials, about, FAQ, contact, landing sections | 2 days |
| M5 Production | SEO, performance, a11y pass, security hardening, deploy, demo mode | 1.5 days |
| M6 Pitch assets | Screenshots, walkthrough video, one-page pitch for caterers | 0.5 day |
| P1 | Daraja sandbox, notifications, quote PDF, guest order tracking | 3 days |

---

## 12. Open questions

1. Is the demo branded as the fictional "Mkeka Kitchen", or tailored to one real caterer you plan to approach? Tailoring means using their real photos, menu and prices.
2. What deposit percentage and cancellation policy should the demo use? The suggested default is 50% deposit, refundable up to 14 days before the event.
3. Which host do you prefer? Suggested: Vercel for the frontend and Render with Neon Postgres for the API, all on free tiers.
4. Should the hero keep strict reference fidelity, or evolve (e.g. a "Plan my event" CTA in the hero)? This PRD recommends evolving, because the conversion goal needs it.
