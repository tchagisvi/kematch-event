# Product vision (initial prompt, before scoping)

The first prompt, written with ChatGPT, described the **long-term vision** of KEMATCH EVENT:
a full professional e-commerce and event platform. It is kept here as the source of the
backlog; the MVP v0.1.0 deliberately builds only a small part of it.

| Area in the vision | In MVP v0.1.0? |
|---|---|
| Brand identity (terracotta / coral / copper / peach / ivory / brown, Playfair Display + Montserrat, slogan « Moments mémorables ensemble », headline « L'art de sublimer vos événements ») | ✅ |
| Catalogue: mini pastries, savory finger food, mocktails, artisan drinks | ✅ 24 products (vision: 150+) |
| Money as integer cents, server never trusts browser prices | ✅ |
| Event quotation form | ✅ (sent by email, not stored) |
| Multilingual site (FR + EN, NL, ES) | ✅ |
| No alcohol sold before legal validation, no invented allergens | ✅ |
| Docker, Git flow main/develop/feature, Conventional Commits, CI, Vercel | ✅ |
| FastAPI backend + PostgreSQL + Alembic migrations | Backlog (US-05) |
| Accounts, roles, admin dashboard, quotation statuses | Backlog (US-05) |
| Stripe payments (cards, Bancontact, deposits) | Backlog (US-06) |
| Gourmet box and wedding cake configurators | Backlog (US-07) |
| Alcoholic cocktails with age verification | Backlog (US-08) |
| Gallery, legal pages, Playwright E2E tests | Backlog |

Why the cut: the course's MVP rule, *"Without this feature, can the user NOT get the core
value?"*. The core value is getting a priced quote request without a phone call; everything
else can be added later, one user story per cycle.
