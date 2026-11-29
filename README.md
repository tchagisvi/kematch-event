# KEMATCH EVENT — « Moments mémorables ensemble »

> Final project — *Building Digital Products with Generative AI* (EUNICE, Marcos Cobo, 2026)
> MVP **v0.1.0** · Next.js · deployed on Vercel

**Production URL:** https://kematch-event.vercel.app  ·  **Repository:** https://github.com/tchagisvi/kematch-event

---

## 1. What it is

**KEMATCH EVENT** is a small Belgian caterer (mini pastries, savory finger food, mocktails,
artisan drinks for weddings, birthdays and receptions). Today every customer asks by phone or
WhatsApp *"what do you make, how much, can you do my event on that date?"* and the owner
re-explains the offer and recalculates prices by hand.

**One sentence:** a website where people organising an event in Belgium browse the KEMATCH
offer, build a priced selection in EUR and send a complete quote request in their language,
without a phone call.

- **Who it's for:** people organising a private event (wedding, birthday, baptism, baby shower)
  or a small corporate reception of 10–500 guests in Belgium, speaking FR, NL, EN or ES.
- **Minimum moment of value:** the customer sees the estimated total of their selection and
  gets a quote reference (`KME-XXXXXX`) ready to send to KEMATCH, in under 5 minutes.

## 2. Features

Full scope and acceptance criteria: [`docs/user-stories.md`](docs/user-stories.md).

| #     | User story | Status |
|-------|------------|--------|
| US-01 | As an event organiser, I want to browse the catalogue by category with EUR prices and minimum quantities, so that I know what I can order. | ✅ MVP |
| US-02 | As an event organiser, I want to add products, change quantities and see the estimated total, so that I can control my budget. | ✅ MVP |
| US-03 | As an event organiser, I want to send a quote request with my event details and selection, so that KEMATCH can confirm availability and price. | ✅ MVP |
| US-04 | As a Dutch-, English- or Spanish-speaking customer, I want to switch the language, so that I understand the offer. | ✅ MVP |
| US-05 | Admin dashboard + PostgreSQL to store and follow up quote requests | Backlog |
| US-06 | Online deposit payment (Stripe, Bancontact) | Backlog |
| US-07 | Gourmet box and wedding cake configurators | Backlog |
| US-08 | Alcoholic cocktails with age verification | Backlog |

What the MVP does:
- **Catalogue** — 24 products in 4 categories (sweet bites, savory bites, mocktails, artisan
  drinks), category filter, price per piece/glass/liter, minimum quantities. Allergens are shown
  as *"to be confirmed"* on purpose: inventing allergen data would be dangerous.
- **Selection** — add, change quantity (never below the minimum), remove; total computed in
  **integer cents**; saved in the browser (`localStorage`).
- **Quote request** — form validated with **the same Zod schema** in the browser and in the
  serverless function `POST /api/quotes`. The server **recomputes the total from the catalogue**
  (it never trusts prices from the browser) and returns a reference. The customer then sends the
  pre-filled request to KEMATCH by email in one click.
- **4 languages** — French by default, English, Dutch, Spanish; the choice is remembered.

## 3. How to run it

**Requirements:** Node.js 22+ and npm, **or** Docker, **or** VS Code + Dev Containers.

**Environment variables:** copy `.env.example` to `.env`. The MVP needs no secret;
`NEXT_PUBLIC_CONTACT_EMAIL` (optional) is the address pre-filled in the quote email.

```bash
# Local
npm ci
npm run dev            # http://localhost:3000

# Quality checks (the same ones run by GitHub Actions on every push)
npm run lint
npm run typecheck
npm test               # 49 Vitest tests
npm run build

# Docker (production build in a container)
docker compose up --build      # http://localhost:3000, health check on /api/health
```

**DevContainer:** open the folder in VS Code → *Reopen in Container* (`.devcontainer/`),
then `npm run dev`.

**API**
- `GET /api/health` → `{ "status": "ok", "service": "kematch-event", "version": "0.1.0" }`
- `POST /api/quotes` → `201 { reference, totalCents }` · `422 { errors: { field: i18nKey } }` ·
  `400` malformed JSON · `413` body too large

**Deployment:** Vercel, production branch `main` (framework auto-detected: Next.js) → https://kematch-event.vercel.app (smoke-tested: pages 200, `/api/health` ok, `/api/quotes` 201 with server-recomputed total, 422 on invalid input).
Every push to `main` redeploys automatically.

**Folder structure**
```
src/app/            pages (/, /panier, /devis) and API routes (/api/health, /api/quotes)
src/components/     UI (client components: catalogue, cart, quote form, language switcher)
src/lib/            business logic, pure and tested: catalogue, money, cart, quote, i18n
tests/              Vitest tests
docs/               user stories and MVP scope
.devcontainer/      development environment
Dockerfile, docker-compose.yml, .github/workflows/ci.yml
CLAUDE.md / AGENTS.md   instructions for the AI agent
```

## 4. How it was built with AI

**Tools:** Claude Code (desktop app, Code tab) as the coding agent; ChatGPT to brainstorm the
first idea.

**The cycle used** (module 05): *requirement → prompt → review the plan → execution &
inspection → commit*, one user story per `feature/*` branch, merged into `develop` with `--no-ff`,
then `develop` → `main` for the release:

```
main ── Initial commit ─────────────────────────────── release v0.1.0
develop ── chore: set up project for AI agents
        ├─ feature/catalogue      feat(catalogue): ...
        ├─ feature/cart           feat(cart): ...
        ├─ feature/quote-request  feat(quote): ...
        └─ feature/i18n           fix(quote): ... / feat(i18n): ...
        └─ chore(ci): GitHub Actions
```

**CLAUDE.md** holds the context the agent reads at every session: the problem, the stack, the
Git rules (main/develop/feature, Conventional Commits), the business rules (money in integer
cents, server recomputes prices, no alcohol, no invented allergens) and the commands.

**The most important decision: cutting scope.** My first prompt (written with ChatGPT) asked
for a full professional platform: Next.js + FastAPI + PostgreSQL + Stripe + admin dashboard +
150 products + Playwright + 11 phases. Following the course ("an MVP is defined more by what it
excludes"), I asked the agent to keep only what delivers the minimum moment of value, and moved
the rest to the backlog (US-05 to US-08). The original prompt is kept as the product vision.

**A real prompt used (US-03):**
```
I want to build this feature:
As an event organiser, I want to send a quote request with my event details and my
selection, so that KEMATCH can confirm availability and the final price.
Acceptance criteria:
- Name, email, optional phone, event type, date at least 7 days ahead, 10–500 guests,
  location, message.
- Validated in the browser AND in POST /api/quotes with the same Zod schema.
- The server recomputes the total from the catalogue and returns a KME-XXXXXX reference.
Create a feature/quote-request branch from develop. Explain your plan first.
Follow CLAUDE.md, don't add anything that is not in the criteria, and write the tests.
```

**What went well**
- Business rules as small pure functions in `src/lib/` → the agent wrote 49 tests that cover
  normal cases, edge cases (minimum quantities, date exactly 7 days ahead, tampered prices,
  corrupted localStorage) and errors (400/413/422).
- One Zod schema shared by the form and the API: same rules, translated error messages.
- A test checks that the 4 languages have exactly the same keys, so a missing translation
  fails the CI.

**What was hard / what the AI got wrong**
- **Next.js 16** has breaking changes (Cache Components on by default). The agent had to read
  the docs shipped in `node_modules/next/dist/docs/` (see `AGENTS.md`) instead of relying on
  memory; for example, reading the date or `localStorage` during render breaks prerendering, so
  it is done after hydration.
- **Dependency conflict:** Vitest 5 required `@types/node` ≥ 22; fixed by upgrading the types.
- **Encoding bug found during the manual test:** a PowerShell edit on Windows corrupted UTF-8
  characters (`—` displayed as `â€”`). Caught by testing the form as a real user, fixed in its
  own commit `fix(quote): ...`. Lesson: always test manually, don't trust "it compiles".
- **The first CI run failed** on GitHub although everything passed locally: the global type
  `LayoutProps` is generated by Next.js inside `.next/` (git-ignored), so a clean machine did
  not have it. Reproduced on a fresh clone, fixed on `fix/ci-typecheck` by running
  `next typegen` before `tsc`. Exactly the "works only on my machine" trap the course warns about.
- **ESLint** rejected a component declared inside another one (`react-hooks/static-components`);
  replaced by a plain function.

## 5. Status and next steps

**Works (v0.1.0):** catalogue + filter, selection with minimums and total, quote request with
double validation and server-computed total, email hand-off, 4 languages, responsive (mobile
tested), Dockerfile (the standalone server it runs was verified with Node; the image itself
was not built on my machine because Docker Desktop was not running), DevContainer, CI, 49 passing tests, Vercel deployment from `main`.

**Known limitations (honest):**
- Quote requests are **not stored on the server**: the customer sends them by email from the
  confirmation screen. Storage + admin follow-up is US-05.
- Prices and products are **demo data** to be validated by KEMATCH; emojis are illustrations,
  not product photos; allergens are not filled in yet.
- No customer accounts, no online payment, no alcohol (Belgian legal checks needed).
- No end-to-end (Playwright) tests yet; the browser flow was tested manually.

**Natural next step (v0.2.0):** US-05 — store quote requests in PostgreSQL (Neon / Vercel
Postgres) with a protected admin page to change their status (pending → quoted → accepted), then
US-06 Stripe deposits in test mode. Then real photos and validated allergen information.
