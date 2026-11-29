@AGENTS.md

# KEMATCH EVENT — instructions for Claude Code

## Project
KEMATCH EVENT (« Moments mémorables ensemble ») is a Belgian caterer: mini pastries,
savory finger food, mocktails and artisan beverages for weddings, birthdays and
corporate events. This repository is the **MVP v0.1.0** of its website.

Problem: today customers ask by phone/WhatsApp "what do you make, how much, can you do my
event on this date?" and the owner re-explains the offer every time.
MVP value: a customer can browse the offer, build a priced selection in EUR and send a
structured quote request for their event in under 5 minutes, in their own language.

## Stack
- Next.js 16 (App Router) + React 19 + TypeScript (strict)
- Tailwind CSS 4
- Zod for validation (shared by the browser and the API route)
- Vitest for unit/integration tests
- Route Handlers in `src/app/api/*` (serverless functions on Vercel)
- DevContainer for development, Docker for running the app, Vercel for production

## Folder structure
- `src/app/` pages (`/`, `/panier`, `/devis`) and API routes (`/api/health`, `/api/quotes`)
- `src/components/` UI components (client components)
- `src/lib/` pure business logic: catalogue, money, cart, quote schema, i18n
- `tests/` Vitest tests (`*.test.ts`)
- `docs/` user stories and decisions

## Conventions
- Source code, identifiers, comments and commit messages in **English**.
- Customer-facing text in **French by default**, translated into EN / NL / ES through
  `src/lib/i18n.ts`. Every new UI string must exist in the 4 languages (a test enforces it).
- Money is always stored as **integer cents** (`priceCents`). Never use floats for money.
- Business rules live in `src/lib/` as pure functions with tests, never inside components.
- The server never trusts prices sent by the browser: `/api/quotes` recomputes totals
  from the catalogue.
- No alcoholic products in the MVP (Belgian age-verification rules not validated yet).
- Do not invent allergen data: products show "allergènes : à confirmer" until validated.

## Working rules
- Git workflow: `main` is production (deployed by Vercel), `develop` is integration,
  each feature goes on `feature/<name>` created from `develop` and merged with `--no-ff`
  after review. Never commit directly to `main`.
- Conventional Commits: `feat`, `fix`, `docs`, `test`, `refactor`, `chore`.
- Continuous testing: every change ships with its tests; `npm run lint`,
  `npm run typecheck`, `npm test` and `npm run build` must pass before merging.
- One user story per cycle: plan first, wait for approval, implement only what the
  acceptance criteria say (no feature creep).
- Never write secrets in the code: use environment variables, `.env` is git-ignored,
  `.env.example` is versioned.
- Development environment: DevContainer (`.devcontainer/`). Run: Docker (`Dockerfile`,
  `docker-compose.yml`). Production: Vercel from `main`.

## Commands
```bash
npm run dev        # http://localhost:3000
npm run lint
npm run typecheck
npm test
npm run build
docker compose up --build   # production build in a container on :3000
```
