import { describe, expect, it } from "vitest";
import { processOrder } from "@/lib/order";
import { processQuote } from "@/lib/quote";
import { isoDatePlusDays, makeReference } from "@/lib/validation";
import { validOrder, validQuote } from "./fixtures";

const NOW = new Date("2026-11-29T12:00:00Z");

describe("processOrder", () => {
  it("accepts a valid delivery order and computes everything server-side", () => {
    const result = processOrder(validOrder, NOW);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.order.reference).toMatch(/^KMO-[A-Z2-9]{6}$/);
    expect(result.order.status).toBe("pending");
    expect(result.order.totals).toMatchObject({ subtotalCents: 3600, deliveryCents: 1500, totalCents: 5100 });
    expect(result.order.lines[0]).toMatchObject({ qty: 24, unitCents: 150 });
  });

  it("ignores prices sent by the browser", () => {
    const tampered = { ...validOrder, totals: { totalCents: 1 }, lines: [{ kind: "product", productId: "macaron", qty: 24, priceCents: 1 }] };
    const result = processOrder(tampered, NOW);
    expect(result.ok && result.order.totals.subtotalCents).toBe(3600);
  });

  it("does not need an address for pickup", () => {
    const result = processOrder({ ...validOrder, zone: "pickup", address: undefined }, NOW);
    expect(result.ok && result.order.totals.deliveryCents).toBe(0);
  });

  it.each([
    ["customer.email", { customer: { ...validOrder.customer, email: "x" } }, "err.email"],
    ["customer.phone", { customer: { ...validOrder.customer, phone: "" } }, "err.phone"],
    ["address.postalCode", { address: { ...validOrder.address, postalCode: "75001" } }, "err.postalCode"],
    ["address.street", { address: { ...validOrder.address, street: "" } }, "err.street"],
    ["acceptTerms", { acceptTerms: false }, "err.terms"],
    ["date", { date: "2026-11-30" }, "err.orderDate"],
    ["lines", { lines: [] }, "err.items"],
    ["lines", { lines: [{ kind: "product", productId: "mojito", qty: 30 }] }, "err.items"],
    ["lines", { lines: [{ kind: "product", productId: "macaron", qty: 12 }] }, "err.minOrder"],
    ["promoCode", { promoCode: "NOPE" }, "err.promoUnknown"],
  ])("rejects an invalid %s", (field, patch, key) => {
    const result = processOrder({ ...validOrder, ...patch }, NOW);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.errors[field]).toBe(key);
  });
});

describe("processQuote", () => {
  it("accepts a complete request with a cake and catalogue items", () => {
    const result = processQuote(validQuote, NOW);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.quote.reference).toMatch(/^KME-/);
    expect(result.quote.status).toBe("pending");
    expect(result.quote.estimatedCents).toBe(120 * 150);
    expect(result.quote.cake?.tiers).toBe(3);
  });

  it("requires at least one service, package, cake or item", () => {
    const result = processQuote({ ...validQuote, services: [], packageId: undefined, cake: undefined, items: [] }, NOW);
    expect(!result.ok && result.errors.services).toBe("err.services");
  });

  it("accepts a date exactly 7 days ahead but not 6", () => {
    expect(processQuote({ ...validQuote, eventDate: isoDatePlusDays(NOW, 7) }, NOW).ok).toBe(true);
    expect(processQuote({ ...validQuote, eventDate: isoDatePlusDays(NOW, 6) }, NOW).ok).toBe(false);
  });

  it.each([
    ["contact.name", { contact: { ...validQuote.contact, name: "A" } }, "err.name"],
    ["eventType", { eventType: "party" }, "err.eventType"],
    ["guests", { guests: 5 }, "err.guests"],
    ["budget", { budget: "" }, "err.budget"],
    ["cake.flavors", { cake: { ...validQuote.cake, flavors: [] } }, "err.flavors"],
    ["cake.servings", { cake: { ...validQuote.cake, servings: 2 } }, "err.servings"],
    ["items", { items: [{ kind: "product", productId: "macaron", qty: 1 }] }, "err.items"],
  ])("rejects an invalid %s", (field, patch, key) => {
    const result = processQuote({ ...validQuote, ...patch }, NOW);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.errors[field]).toBe(key);
  });

  it("builds references from an unambiguous alphabet", () => {
    expect(makeReference("KME", () => 0)).toBe("KME-AAAAAA");
  });
});
