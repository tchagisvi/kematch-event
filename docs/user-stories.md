# MVP scope & requirements — KEMATCH EVENT

## 1. Clarify the idea

**What specific problem does it solve?**
Customers of KEMATCH EVENT (a small Belgian event caterer) ask the same questions by phone
and WhatsApp: *what do you make, how much does it cost, can you do my event on this date?*
The owner re-explains the offer and re-calculates prices by hand for every request.

**For whom, exactly?**
People in Belgium organising a private event (wedding, birthday, baptism, baby shower) or a
small corporate reception for 20–200 guests, who want sweet and savory bites and drinks.
They speak French, Dutch, English or Spanish.

**What's the minimum moment of value?**
The moment the customer sees the estimated total in EUR of their selection and sends a
complete quote request (date, guests, products) without making a phone call.

## 2. User stories

| #     | User story | MVP / Backlog |
|-------|------------|---------------|
| US-01 | As an event organiser, I want to browse the KEMATCH catalogue by category (sweet bites, savory bites, mocktails, artisan drinks) with prices in EUR and minimum quantities, so that I know what I can order. | MVP |
| US-02 | As an event organiser, I want to add products to a selection, change quantities and see the estimated total, so that I can control my budget. | MVP |
| US-03 | As an event organiser, I want to send a quote request with my event details and my selection, so that KEMATCH can confirm availability and the final price. | MVP |
| US-04 | As a Dutch-, English- or Spanish-speaking customer, I want to switch the site language, so that I understand the offer. | MVP |
| US-05 | As the owner, I want an admin dashboard to manage products and quote requests (PostgreSQL), so that I can follow up each request. | Backlog |
| US-06 | As a customer, I want to pay a deposit online (Stripe, Bancontact), so that my date is booked. | Backlog |
| US-07 | As a customer, I want to configure a gourmet box or a wedding cake, so that I get a tailor-made product. | Backlog |
| US-08 | As an adult customer, I want to order alcoholic cocktails, after age verification, so that my reception is complete. | Backlog |

Out of the MVP on purpose: accounts, payments, admin, database, alcohol. The MVP is a
complete product for one specific problem: "get a priced quote request without a phone call".

## 3. Acceptance criteria

**US-01 Catalogue**
- 4 categories, each with at least 6 products; name, description, price per piece in EUR, minimum quantity.
- Category filter; allergens shown as "to be confirmed" (no invented data).
- No alcoholic product.

**US-02 Selection (cart)**
- Add / change quantity / remove; quantity can't go below the product minimum.
- Total computed in integer cents and displayed in EUR (Belgian format).
- The selection survives a page reload (localStorage).

**US-03 Quote request**
- Form: name, email, phone (optional), event type, date (at least 7 days ahead), guests (10–500), location, message.
- Validated in the browser AND in `POST /api/quotes` with the same Zod schema.
- The server recomputes the total from the catalogue (it never trusts browser prices) and returns a reference `KME-XXXXXX`.
- Clear error messages; empty selection is refused.

**US-04 Languages**
- FR (default), EN, NL, ES; choice remembered; a test ensures every key exists in the 4 languages.

## 4. Initial prompt for Claude (cycle: requirement → prompt → review → execution → commit)

```
I want to build this feature:
As an event organiser, I want to browse the KEMATCH catalogue by category (sweet bites,
savory bites, mocktails, artisan drinks) with prices in EUR and minimum quantities,
so that I know what I can order.

Acceptance criteria:
- 4 categories, at least 6 products each, price per piece stored in integer cents.
- Category filter; allergens shown as "to be confirmed"; no alcoholic product.

Create a feature/catalogue branch from develop. Before writing any code, explain your plan
and which files you will touch, and wait for my approval. Follow the conventions in
CLAUDE.md and don't add anything that is not in the criteria. Write the corresponding tests.
```
