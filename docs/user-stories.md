# Scope & user stories — KEMATCH EVENT

## 1. Clarify the idea

**What specific problem does it solve?**
Customers of KEMATCH EVENT (a Belgian event caterer) ask the same questions by phone and
WhatsApp: *what do you make, how much, can you do my event on this date?* The owner re-explains
the offer, recalculates prices by hand and loses track of requests spread across messages.

**For whom, exactly?**
- **Customers:** people in Belgium organising a wedding, birthday, baptism, baby shower,
  traditional ceremony or corporate reception (10–1000 guests), speaking FR, NL, EN or ES.
- **The owner:** one person who needs every order and quote request in one place, with a status.

**Minimum moment of value**
The customer gets a priced order or a quote reference in minutes, and the owner sees it
immediately in her dashboard (and on WhatsApp / by email).

## 2. User stories

| #     | User story | Version |
|-------|------------|---------|
| US-01 | As an event organiser, I want to browse the catalogue by category with EUR prices and minimum quantities, so that I know what I can order. | v0.1 ✅ |
| US-02 | As an event organiser, I want a cart with quantities and an estimated total, so that I can control my budget. | v0.1 ✅ |
| US-03 | As an event organiser, I want to send a quote request for my event, so that KEMATCH can confirm availability and price. | v0.1 ✅ → v0.2 multi-step + stored |
| US-04 | As a Dutch-, English- or Spanish-speaking customer, I want to switch the language, so that I understand the offer. | v0.1 ✅ |
| US-05 | As a customer, I want to search and filter the full catalogue (162 products, drinks in 7 volumes) and see a page per product, so that I find exactly what fits my event. | v0.2 ✅ |
| US-06 | As a customer, I want to build a gourmet box of 12 to 200 pieces with a personal message, so that I get a ready-to-serve assortment. | v0.2 ✅ |
| US-07 | As a bride or parent, I want to configure a wedding or personalised cake and request a quote, so that I get a tailor-made cake. | v0.2 ✅ |
| US-08 | As a customer, I want to place an order with delivery or pickup, a date, a time slot and a promo code, so that I don't need to call. | v0.2 ✅ |
| US-09 | As a customer, I want to track my order status with my reference and email, so that I know when it is confirmed and ready. | v0.2 ✅ |
| US-10 | As the owner, I want a protected dashboard with my orders, quote requests, statuses and real KPIs, so that nothing gets lost. | v0.2 ✅ |
| US-11 | As the owner, I want each request on WhatsApp / by email, so that I can answer quickly. | v0.2 ✅ (WhatsApp link; email if Resend configured) |
| US-12 | Online payment (Stripe, Bancontact, deposits) | Backlog |
| US-13 | Customer accounts, order history, password reset | Backlog |
| US-14 | Product management from the admin (prices, photos, allergens) | Backlog |
| US-15 | Alcoholic cocktails sold online with age verification | Backlog (legal validation) |

## 3. Key acceptance criteria (all covered by tests)

- Money is integer cents; **the server recomputes every price**, discount and delivery fee.
- Minimum quantity per product; alcoholic products can't be ordered online (quote only).
- Box: size in {12, 24, 36, 48, 60, 100, 200}, sweet/savory only, pieces = size; volume discount 5 % from 60, 10 % from 100.
- Order: Belgian postal code for delivery, date ≥ slowest lead time, minimum order 30 €, terms accepted.
- Quote: date ≥ 7 days, 10–1000 guests, budget range, at least one service / package / cake / item.
- Admin: password + HttpOnly SameSite=Strict signed cookie, 8 h expiry, 5 login attempts / 15 min.
- Tracking: same answer for unknown reference and wrong email (no data leak).
