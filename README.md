<p align="center"><img src="public/logo/kematch-event-logo.webp" alt="KEMATCH EVENT" width="220"></p>

# KEMATCH EVENT — « Moments mémorables ensemble »

> Final project — *Building Digital Products with Generative AI* (EUNICE, Marcos Cobo, 2026)
> **v0.10.0** · Next.js 16 · Docker Compose · PostgreSQL (Neon) · deployed on Vercel · built with Claude Code

**Production:** https://kematch-event.vercel.app  ·  **Repository:** https://github.com/tchagisvi/kematch-event

---

## 1. What it is

**KEMATCH EVENT** is a Belgian event caterer: mini pastries, savory finger food (with African
flavours), mocktails, signature drinks, artisan juices (bissap, ginger…), wedding cakes and
event decoration. Customers used to ask everything by phone/WhatsApp and the owner recalculated
prices by hand and lost track of requests.

**One sentence:** an e-commerce and event-quotation platform where customers in Belgium order
catering or request a tailor-made event quote in their language (FR, NL, EN, ES, 中文), and where the owner manages
every order and request from one dashboard.

- **For whom:** people organising weddings, birthdays, baptisms, baby showers, traditional
  ceremonies or corporate receptions in Belgium (FR / NL / EN / ES / ZH) — and the owner.
- **Minimum moment of value:** the customer gets a priced order or a quote reference in minutes,
  and the owner sees it instantly in her dashboard (and on WhatsApp / by email).

## 2. Features

All user stories and acceptance criteria: [`docs/user-stories.md`](docs/user-stories.md).

| Area | What works |
|---|---|
| **Catalogue** (`/boutique`) | 162 products in 6 categories (sweet, savory, mocktails, 14 KEMATCH signature mocktails, artisan drinks in 7 volumes 250 ml → 5 L, cocktails). Accent-insensitive search, filters (category, vegetarian/meat/fish/chocolate/fruity/spicy/bestseller, colour, max price), sorting. One SEO page per product (`/produits/[id]`) with variants, quantity, lead time. |
| **Gourmet box** (`/box`) | 12 / 24 / 36 / 48 / 60 / 100 / 200 pieces, pick sweet & savory pieces, live progress bar, packaging fee, volume discount (5 % / 10 %), auto-fill, personal message. |
| **Cake configurator** (`/gateaux`) | Wedding / layer / birthday / baptism / number / bento / corporate cake: servings, tiers (live preview), up to 3 flavours, filling, frosting, colours, style, flowers, inscription → sent into the quote. |
| **Events** (`/evenements`) | How it works in 4 steps; 4 packages (Essentielle, Élégance, Prestige, Royal Signature), each with its target events and guest range and a detailed list of what is included; **comparison table** (13 services × 4 packages); 10 services → pre-filled quote. The selected package is also explained inside the quote form. |
| **Quote request** (`/devis`) | 4-step form (event → services → contact → summary), **stored in PostgreSQL**, reference `KME-XXXXXX`, then one click to send it on **WhatsApp** (pre-filled message) or by email via **Gmail, Outlook, the mail app or copy-to-clipboard** (a plain `mailto:` link does nothing on PCs without a configured mail app). Owner notified by email if Resend is configured. |
| **Quote estimate & detailed quote** | While filling in the quote form, the customer sees a **live, itemised estimate in euros** (package × guests, each service, cake priced by servings / tiers / frosting / flowers / style, set-up, delivery, catalogue items; services already in a package shown as "included"), with a total, an indicative range and the 30 % deposit. The server recomputes and stores it. In the admin, the estimate pre-fills an **editable quote**: change any amount, add lines (labour, transport, equipment…), the total is recomputed by the server; "Save and send" makes the **detailed quote** visible to the customer on the tracking page. All demo prices live in `src/lib/estimate.ts`. |
| **PDF quote (pro forma)** | Professional A4 PDF generated on the server with pdf-lib: KEMATCH EVENT logo in the header, as a watermark and in the footer; client and event boxes; itemised price table; total incl. VAT, 30 % deposit and balance; conditions, "approved" signature area, "ACCEPTÉ" stamp once accepted; automatic page breaks with header/footer and page numbers. The admin previews/downloads it (`GET /api/quotes/pdf?ref=…`, admin session) or **emails it to the customer as an attachment in one click** ("📧 Envoyer le devis PDF par e-mail", `POST /api/admin/quotes/email`, Resend; branded HTML email, reply-to the owner); the customer downloads it from the tracking page once the quote is sent (`POST /api/quotes/pdf` with reference + email). The logo is regenerated with `node scripts/make-pdf-logo.mjs`. |
| **Cart & checkout** (`/panier`, `/commande`) | Products, variants and boxes; delivery zones (Brussels, Brabant, Wallonia, Flanders, free above a threshold) or pickup; Belgian postal code check; date ≥ preparation time; time slot; promo codes (`BIENVENUE10`, `MARIAGE2027`, `KEMATCH20`); minimum order 30 €. **Order stored** with status *pending*, reference `KMO-XXXXXX`. No online payment (on purpose). |
| **Tracking** (`/suivi`) | Order (`KMO-`) or quote request (`KME-`) + email → status timeline (order: pending → confirmed → preparing → ready → delivered → completed; quote: received → under review → quote sent → accepted, with the quoted amount). |
| **Admin** (`/admin`, ⚙️ button in the header and link in the footer) | Password-protected (show/hide password eye). **History of the last 6 months** (bar charts: revenue, orders, quote requests + monthly table), quote acceptance rate. Status changes are applied instantly on screen, confirmed by a toast and rolled back if the server refuses; "Refresh" shows the time of the last update. KPIs computed from real records (total sales, month revenue, orders, average basket, pending quotes), order status distribution, top products, upcoming events; change order/quote statuses, set the quoted amount, internal note, reply by email/WhatsApp. |
| **5 languages** | FR (default), EN, NL, ES and Mandarin Chinese (简体中文) — 363 UI messages + every product name/description; language menu with SVG flags (emoji flags don't render on Windows). |
| **Contact** (`/contact`, menu, footer) | Contact form (subject, optional order/quote reference, message, consent, anti-spam honeypot, rate limit) **stored in PostgreSQL** with a `KMM-XXXXXX` reference and shown in the admin **Messages** tab (new / answered / archived, reply by Gmail or WhatsApp). **Floating WhatsApp button** on every page; footer with WhatsApp, Instagram, TikTok and Snapchat icons linking to the official KEMATCH EVENT accounts (Facebook shown once its URL is set). |
| **Dark mode** | Sun/moon toggle in the header, remembered per browser, defaults to the device setting, no flash on load. |
| **Brand** | Official logo, palette terracotta/coral/copper/peach/ivory/brown, Playfair Display + Montserrat, responsive, keyboard-accessible, reduced-motion support. Legal pages as templates (`/infos/...`). |

**Business rules enforced on the server:** money in integer cents; the browser never decides
prices (the API recomputes subtotal, discount, delivery and total from the catalogue);
alcoholic products are visible but quote-only (Belgian age rules); no invented allergens.

**Backlog:** Stripe/Bancontact payment and deposits, customer accounts, product management from
the admin (prices/photos/allergens), real product photos, alcohol sales with age verification,
Playwright end-to-end tests.

## 3. How to run it

**Requirements:** Node.js 22+, or Docker, or VS Code + Dev Containers.

**Environment variables** — copy `.env.example` to `.env.local`:

| Variable | Needed for |
|---|---|
| `DATABASE_URL` | PostgreSQL (Neon). Without it: in-memory store (dev/tests only). |
| `ADMIN_PASSWORD` | Enables `/admin` (≥ 8 characters). |
| `NEXT_PUBLIC_WHATSAPP_NUMBER` | WhatsApp buttons (e.g. `32470123456`). |
| `NEXT_PUBLIC_CONTACT_EMAIL` | Contact email shown on the site. |
| `NEXT_PUBLIC_FACEBOOK_URL`, `NEXT_PUBLIC_INSTAGRAM_URL`, `NEXT_PUBLIC_TIKTOK_URL` | Social icons in the footer and contact page (hidden when empty). |
| `RESEND_API_KEY`, `NOTIFY_EMAIL`, `EMAIL_FROM` | Emails via Resend: owner notifications and PDF quotes sent to customers. Without a verified domain, Resend only delivers to the Resend account's own address (testing); verify a domain in Resend and set `EMAIL_FROM=KEMATCH EVENT <devis@your-domain>` to email any customer. |

```bash
npm ci
npm run dev            # http://localhost:3000
npm run lint
npm run typecheck
npm test               # 121 Vitest tests (unit + API integration)
npm run build          # 162 product pages prerendered
docker compose up --build   # website + PostgreSQL in Docker → http://localhost:3000
```

Tables (`orders`, `quotes`, `messages`) are created automatically on first use (`CREATE TABLE IF NOT EXISTS`).

### Run everything with Docker (one command)

Requirements: Docker Desktop. Nothing else (no Node, no PostgreSQL) is needed on the machine.

```bash
docker compose up --build        # builds the image and starts 2 containers
# → website:  http://localhost:3000
# → admin:    http://localhost:3000/admin   (local password: kematch-local-admin)
docker compose ps                # both services "healthy"
docker compose logs -f web       # application logs
docker compose down              # stop (data kept in the "pgdata" volume)
docker compose down -v           # stop and delete the local database
```

| Service | Image | Role |
|---|---|---|
| `db` | `postgres:16-alpine` | PostgreSQL with a persistent volume and a `pg_isready` health check; not exposed outside Docker |
| `web` | built from `Dockerfile` (multi-stage, Next.js standalone, non-root user) | the website on port 3000, starts only when `db` is healthy; health check on `/api/health` |

The app picks its database driver from `DATABASE_URL`: the Neon HTTP driver for Neon (Vercel), the
standard `postgres` TCP driver for any other PostgreSQL — such as the `db` container. Optional
values (`ADMIN_PASSWORD`, `NEXT_PUBLIC_WHATSAPP_NUMBER`, `POSTGRES_PASSWORD`…) can be put in a `.env`
file next to `docker-compose.yml`; the local defaults are for demo only.

**Docker vs Vercel:** Docker runs the complete stack on any machine (demo, development, a VPS);
Vercel runs the same code in production with a managed Neon database. Same app, two targets.

**API**

| Route | |
|---|---|
| `GET /api/health` | status |
| `POST /api/quotes` | create a quote request → `201 { reference, estimatedCents, summary }`, `422` field errors, `429` rate limit |
| `POST /api/orders` | create an order → `201 { order, summary }` |
| `POST /api/contact` | contact message → `201 { reference }` (KMM-…), `422`, `429` |
| `POST /api/orders/track` | `{ reference, email }` → public order status |
| `GET/POST/DELETE /api/admin/session` | session state / login / logout |
| `GET/PATCH /api/admin/data` | dashboard data / update order or quote (admin only) |

**Deployment (Vercel):** production branch `main`; Storage → Neon (sets `DATABASE_URL`);
Settings → Environment Variables for the others; every push to `main` redeploys.

**Structure**
```
src/app/          pages + API route handlers
src/components/   UI (client components)
src/lib/          business logic (pure, tested): catalogue, cart, box, checkout, order, quote,
                  store (Postgres/memory), auth, notify, stats, i18n + messages/{fr,en,nl,es,zh}
tests/            Vitest
docs/             user stories, product vision
```

## 4. How it was built with AI

**Agent:** Claude Code (desktop app). **Cycle** from the course: *requirement → prompt → plan →
execution & inspection → commit*, `feature/*` branches → `develop` (`--no-ff`) → `main`.
`CLAUDE.md` gives the agent the context and rules at every session.

**Two iterations, on purpose:**
1. **v0.1.0 — strict MVP.** My first prompt (written with ChatGPT) described a huge platform
   (FastAPI + PostgreSQL + Stripe + admin + 150 products + 11 phases). I first cut it to 4 user
   stories (catalogue, cart, quote, languages) to have a deployed product quickly.
2. **v0.2.0 — from MVP to product.** Testing v0.1 as a real user showed its limits: the quote
   "sent by email" only opened the local mail client, nothing reached the business, and the
   offer was too thin. I went back to the original vision and added storage, orders, box and cake
   configurators, WhatsApp hand-off and an admin dashboard — still without payment.

**Multi-agent work:** while Claude Code wrote the business logic and UI, it delegated two
independent tasks to sub-agents in parallel: typing the full 162-product catalogue in 4 languages,
and translating the 363 UI messages (then again for Chinese in v0.3.0). Their output was checked by the type system and by tests
(same keys in every language, same placeholders, prices in integer cents, unique ids).

**A real prompt (v0.2):**
```
Je trouve ça trop simpliste. […] Applique le prompt que ChatGPT t'a donné, avec dans la mesure
du possible des fonctionnalités qui sont effectives. On peut laisser le paiement, mais mettre des
choses assez complètes. J'ai envoyé la demande par email, ça ne fonctionne pas. Propose aussi un
envoi de demande par WhatsApp. […] Je t'ai envoyé le logo.
```

**What went well**
- Business rules as pure functions in `src/lib/` → 121 tests, including API integration tests
  with an in-memory store (no database needed to test).
- Shared Zod schemas: the browser shows errors instantly, the server re-validates everything.
- Tests caught 2 real bugs before deployment: a wrong error message when an order line was invalid,
  and quotes accepting quantities below the product minimum.

**What was hard**
- **Next.js 16** breaking changes (Cache Components): no `Date`/`localStorage` during render;
  the agent read the docs shipped in `node_modules/next/dist/docs/` (`AGENTS.md`).
- **"Works on my machine":** the first CI run failed because generated route types live in the
  git-ignored `.next/` folder → fixed with `next typegen` before `tsc`.
- **Windows encoding:** a PowerShell edit corrupted UTF-8 characters (`—` shown as `â€”`); found
  during manual testing, fixed in its own commit.
- **Vercel login:** an existing Vercel account had the same email as GitHub; it had to be linked
  from *Login Connections*.
- **User feedback loop (v0.4.1):** testing as a real user showed that `mailto:` links do nothing without a configured mail app, that the packages were not explained, and that the admin password had no show/hide button → each became a small user story.
- **Admin status changes that "did not work" (v0.5.0):** the database was updated, but the status menu sat inside a collapsible `<summary>` (a real mouse click toggled the row instead), the menu snapped back while saving and there was no feedback. Fixed with a separate menu, optimistic update + rollback, toasts and a last-refresh time.
- **Scope:** finding the balance between the course's "small MVP" and a product rich enough to be
  useful — solved by shipping v0.1 first, then v0.2.

## 5. Status and next steps

**Works (v0.10.0):** everything in section 2, 121 passing tests, lint + typecheck + build in CI,
deployed on Vercel with Neon PostgreSQL, and runnable anywhere with `docker compose up --build`
(website + PostgreSQL containers, verified end to end).

**Honest limitations**
- No online payment: orders are *pending* until the owner confirms and sends payment details.
- Prices, recipes and packages are **demo data to be validated** by KEMATCH; product visuals are
  illustrations (emoji cards), not photos; allergens not filled in yet; legal pages are templates.
- Emailing PDF quotes to customers requires a domain verified in Resend; until then Resend only delivers to the account owner (the admin can still download the PDF and attach it).
- Rate limiting is in memory per server instance (good enough for this scale, not for a big shop).
- The admin area is French-only (it is used by the owner).

**Next (v0.7.0):** Stripe test mode with Bancontact and event deposits; product management in
the admin (prices, photos, allergens); customer accounts with order history; Playwright E2E tests.
