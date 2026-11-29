# Product vision vs. what is built

The first prompt (written with ChatGPT) described the long-term vision of KEMATCH EVENT: a full
professional e-commerce and event platform. v0.1.0 built a strict MVP; v0.2.0 implements most of
the vision, except payment and accounts.

| Area in the vision | v0.1.0 | v0.2.0 |
|---|---|---|
| Brand identity (logo, palette, fonts, slogan, headline) | partial | ✅ official logo |
| Full catalogue: sweets, savory, mocktails, signature, artisan drinks with volumes, cocktails | 24 products | ✅ 162 products |
| Search, filters (category, diet tags, colour, price), product pages | category only | ✅ |
| Gourmet box configurator (12 → 200 pieces) | — | ✅ |
| Wedding / personalised cake configurator → quote | — | ✅ |
| Event services + 4 packages (Essentielle → Royal Signature) | — | ✅ |
| Multi-step quotation stored in PostgreSQL with statuses | email only | ✅ + WhatsApp |
| Cart, checkout, delivery zones, pickup, promo codes, lead time | cart only | ✅ (no payment) |
| Order statuses and customer tracking | — | ✅ |
| Admin dashboard with real KPIs, orders, quotes | — | ✅ |
| Money as integer cents, server-side prices, no alcohol online, no invented allergens | ✅ | ✅ |
| FR / EN / NL / ES | ✅ | ✅ |
| Docker, Git flow, Conventional Commits, CI, Vercel | ✅ | ✅ + Neon Postgres |
| Legal pages | — | templates |
| FastAPI backend + Alembic | — | replaced by Next.js API routes (one deployable app on Vercel) |
| Stripe (cards, Bancontact, deposits) | — | Backlog |
| Customer accounts, roles, password reset | — | Backlog (admin password only) |
| Product management from the admin, image upload | — | Backlog |
| Playwright E2E tests | — | Backlog |
