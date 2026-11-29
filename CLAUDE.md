@AGENTS.md

# KEMATCH EVENT — instructions for Claude Code

## Project
KEMATCH EVENT (« Moments mémorables ensemble ») is a Belgian event caterer: mini pastries,
savory finger food, mocktails, signature drinks, artisan juices, wedding cakes and decoration.
This repository is its website: catalogue + cart + checkout (no online payment yet), gourmet box
and cake configurators, multi-step event quotes, order tracking and an admin dashboard.
Current version: **v0.10.0**. Scope and user stories: `docs/user-stories.md`.

## Stack
- Next.js 16 (App Router, Cache Components) + React 19 + TypeScript strict, Tailwind CSS 4
- Zod (schemas shared by the browser and the API routes)
- PostgreSQL on Neon via `@neondatabase/serverless` (`src/lib/store.ts`); in-memory store when
  `DATABASE_URL` is not set (local dev and tests)
- Vitest; GitHub Actions CI; Vercel (production from `main`); DevContainer; Docker

## Folder structure
- `src/app/` pages and Route Handlers (`/api/quotes`, `/api/orders`, `/api/orders/track`,
  `/api/admin/session`, `/api/admin/data`, `/api/health`)
- `src/components/` client components
- `src/lib/` pure business logic: `catalogue(-data)`, `cart`, `box`, `checkout`, `order`, `quote`,
  `validation`, `store`, `auth`, `notify`, `stats`, `i18n` + `messages/{fr,en,nl,es}.ts`
- `tests/` Vitest (`fixtures.ts` holds shared valid payloads)

## Conventions
- Code, identifiers, comments, commits in **English**. Customer UI in **French by default**,
  translated in EN/NL/ES/ZH: add every new key to `messages/fr.ts` AND the 4 other files (a test
  checks identical keys and placeholders). The admin area is French-only.
- Money is always **integer cents**. Never floats.
- The server is the authority: API routes recompute prices, discounts, delivery fees and lead
  times from the catalogue; never trust prices, totals or statuses from the browser.
- Alcoholic products: visible, quote-only (no online sale until Belgian rules are validated).
- Never invent allergen or certified dietary information.
- No `Date`, `Math.random` or `localStorage` during render (Cache Components): read them in
  effects or event handlers.
- Admin endpoints must call `isAdminRequest()`; secrets only in env vars (`.env.example`).

## Working rules
- Git workflow: `main` = production (Vercel), `develop` = integration, `feature/<name>` from
  `develop`, merged with `--no-ff` after review; fixes on `fix/<name>`. Never commit to `main` directly.
- Conventional Commits: `feat`, `fix`, `docs`, `test`, `refactor`, `chore`.
- Every change ships with tests; `npm run lint`, `npm run typecheck`, `npm test`, `npm run build`
  must pass before merging. Explain the cause of a failing test before fixing it; never weaken a test.
- One user story per cycle: plan first, implement only the acceptance criteria.

## Commands
```bash
npm run dev | lint | typecheck | test | build
docker compose up --build   # web + PostgreSQL (db) → http://localhost:3000
docker compose down -v      # stop and delete the local database
```
Database driver: `src/lib/store.ts` uses the Neon HTTP driver for `*.neon.tech` URLs (Vercel) and
postgres.js for any other PostgreSQL (the `db` service). Always cast JSON parameters with `::jsonb`.
