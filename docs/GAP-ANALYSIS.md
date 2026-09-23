# Mkeka Kitchen: Gap Analysis

Audit date: 2026-09-23. Sources: the full source tree, `Mkeka-implementation-prompt.md`, the reference contact sheet, a production build (`vite build` passes, 418 KB JS / 131 KB gzip), and an API smoke test (health, 13 dishes, guest order creation all work).

Legend: ✅ done · 🟡 partial · ❌ missing or wrong

> **Progress update (2026-09-23, branch `feat/catering-core`):** done so far: git repo, catering API (packages, estimates, leads, availability, gallery, testimonials), admin leads pipeline and events calendar, the quote builder at `/plan`, landing sections, production hardening (config checks, rate limits, validation, demo gating, security headers), guest order lookup, like/unlike fix, removed `ForegroundIsland`, accent-coloured rating badge, chef bio, a legible bottom nav with **Plan my event** as the emphasised control, code-split routes, error boundary, SEO/OG/JSON-LD, Vercel and Render configs, CI, and tests (51 backend at ~94% coverage, 15 frontend).
> **Images (round 1):** services, gallery, package, mobile-kitchen and 5 plate images are live (watermark cropped, ~1.1 MB total). 8 plates, the desktop kitchen and the mkeka texture need regenerating (see `docs/IMAGE-PROMPTS.md`, Round 2).
> **Still open:** round-2 images, OG image, Daraja M-Pesa, email/SMS notifications, quote PDF, admin UI for packages/gallery/testimonials (the API exists), Flask-Migrate, E2E tests, Lighthouse pass, and deploying.

---

## 1. Implementation prompt vs. current code (home page)

| Area | Prompt target | Current state | Status |
|------|---------------|---------------|--------|
| Kitchen background | Bright kitchen, landmarks aligned | `kitchen-reference.jpg` (a frame from the reference video) at 120% size and 0.9 opacity | 🟡 Works, but the asset is **someone else's** (replace with a generated one) |
| Hero plate size | ~300 px at 1280 px width | 220 / 280 / **340 px** | 🟡 Slightly large |
| Plate shape | Keep the plate's silhouette; no forced circle | `rounded-full object-cover` crops every photo to a circle | ❌ Needs cut-out top-down plate images first |
| Floating/bobbing loop | Remove | Removed | ✅ |
| Subtitle under title | Remove | Removed | ✅ |
| Hero actions | `Play video` + `Order food`, no price | Only `Order food`; no Play video | 🟡 Replace Play video with **Plan my event** (see PRD) |
| Title lockup | Thin line + very heavy line | Cormorant serif light + Outfit 900 | ✅ Deliberate deviation, works |
| Info card | Tabs, big **accent-coloured** rating badge, chef, short bio, like/dislike, no avatar, no price | Tabs ✅, no avatar ✅, no price ✅; rating badge is cream, not accent ❌; shows `description` instead of `chef_bio` ❌; dislike replaced by bookmark (no function) 🟡 | 🟡 |
| Like button | Persist likes | Toggling off still leaves the server count incremented; clicking repeatedly spams `/like` | ❌ Bug |
| Dish selector | ~4 items, active vertical card, circle + label, no price, arrows beside | Active vertical card ✅, labels ✅, no price ✅, arrows ✅; shows 5 items; active image is a rectangle, not a circle | 🟡 |
| Vertical pagination | Thin, subtle | Present | ✅ |
| Top bar | Understated search + menu | Correct; cart hidden on desktop | ✅ |
| Bottom nav | Icon row on the wall, no pill, one emphasised control | White **floating pill with backdrop blur** (the prompt forbids this); no emphasised control | ❌ |
| Foreground island | (not in prompt) | CSS-drawn counter and two dots over the photo's real island; reads as a glitch | ❌ Remove |
| Transition choreography | Coordinated phases, single state machine | Single `activeIndex` ✅; hero and card use `AnimatePresence` with staggered delays 🟡; no phased whitespace | 🟡 |
| Responsive | Desktop first, then proportional | Mobile stacks with fixed carousel and nav; not QA'd | 🟡 |
| Visual QA passes vs. frames | 2 passes | No evidence | ❌ |

**Verdict:** roughly 60% of the reference-fidelity work is done. The biggest remaining items are **the assets themselves** (cut-out plates and our own kitchen), the bottom nav, the rating-badge accent, and removing `ForegroundIsland`.

---

## 2. Missing for a complete catering website

The current app is a **restaurant ordering app**. A caterer mainly sells **events**. Missing:

| Missing | Why it matters | PRD ref |
|---------|----------------|---------|
| Event quote builder with instant per-head estimate | The main conversion for a caterer | F4 |
| Packages / per-head pricing | Answers "how much?" before the client asks | F3 |
| Services (weddings, corporate, memorials, parties, office meals) | Clients search by event type | F2 |
| Gallery of past events | Trust: proof of scale and presentation | F5 |
| Testimonials, trust bar, credentials | Trust | F6, F7 |
| About, FAQ, contact, service area | Basic expectations of a business site | F7–F9 |
| Leads pipeline and events calendar in admin | The caterer's actual daily work | F10, F11 |
| Landing sections below the hero | The home page today is a single fixed screen with no story | F1 |
| Real M-Pesa (Daraja), notifications, quote PDF | Needed before a real caterer can use it | F16–F18 |

---

## 3. Deployment and production readiness

| Issue | Where | Severity |
|-------|-------|----------|
| **Not a git repository** | project root | HIGH (portfolio) |
| Default secrets fall back silently (`mkeka-dev-secret-change-me`) | `backend/config.py:12` | CRITICAL in prod |
| Demo admin `+254700000000 / admin123` is seeded unconditionally | `backend/seed_data.py` | CRITICAL in prod (make it demo-only or read-only) |
| `debug=True` in the app entry | `backend/app.py:86` | HIGH (use gunicorn in prod) |
| CORS `origins: "*"` | `backend/app.py:56` | MEDIUM |
| No rate limiting (login brute force, like spam, order spam) | all routes | HIGH |
| Guests can mark any order **paid** by supplying its phone number | `routes/orders.py:127` | HIGH once real payments exist (fine as a simulation) |
| No upper bound on `qty` or text-field lengths | `routes/orders.py:82` | MEDIUM |
| `/api/admin/seed` wipes all dishes | `routes/admin.py:151` | HIGH in prod (gate behind `DEMO_MODE`) |
| Ad-hoc `_migrate_schema` instead of Flask-Migrate | `backend/app.py:18` | MEDIUM |
| No deploy config (Dockerfile/Procfile/gunicorn, `vercel.json` SPA rewrites) | — | HIGH |
| SQLite on ephemeral hosts loses data | `config.py` | HIGH (use Neon/Supabase Postgres) |
| `DELIVERY_FEE` and WhatsApp number duplicated in frontend and backend | `frontend/src/constants.js` | LOW (serve from `/api/settings`) |
| **Zero tests**; no CI | — | HIGH (portfolio and the ECC standard) |
| No route code-splitting; admin ships in the public bundle | `App.jsx` | MEDIUM |
| Images unoptimised (e.g. `mukimo.jpg` 1280×2560, 690 KB); no WebP/AVIF or `srcset` | `public/dishes` | MEDIUM |
| `theme-color` is `#0d0d12` (dark) on a light site; emoji favicon; no OG tags, sitemap or JSON-LD | `index.html` | MEDIUM |
| Guest order page is empty after refresh (the GET needs a JWT) | `OrderSuccessPage.jsx:19` | MEDIUM |
| README mentions `public/kitchen.jpg`, which does not exist | `README.md` | LOW |

## 4. Clean-up list

- `frontend/public/kitchen-refined.jpg`: **a bedroom photo**, still referenced by `KITCHEN_BG` in `constants.js` (unused constant)
- `frontend/public/kitchen1.png`, and the 9 `k_*.jpg` stock photos in the project root (a bathroom, house exteriors, living rooms). None are used.
- `frontend/src/components/GlassPanel.jsx`: not imported anywhere
- `../frontend.zip` (37 MB) in the parent folder
- Dish photos: sourced from Unsplash IDs with a **loremflickr** fallback, so licences and attribution are unknown. Replace them all with generated images.

## 5. Knowledge graph

`graphify-out/` holds the codebase graph (`graph.html`, `GRAPH_REPORT.md`). Core abstractions: `Dish`, `Order`, `User`, `useCart()`, `useToast()`, `admin_required()`. No import cycles.
