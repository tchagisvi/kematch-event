import { describe, expect, it } from "vitest";
import { isoDatePlusDays, makeReference, processQuote } from "@/lib/quote";
import { POST } from "@/app/api/quotes/route";

const NOW = new Date("2026-11-29T12:00:00Z");

const valid = {
  name: "Awa Diallo",
  email: "awa@example.com",
  phone: "+32 470 12 34 56",
  eventType: "wedding",
  eventDate: "2027-06-12",
  guests: 120,
  location: "Bruxelles",
  message: "Thème or et blanc",
  items: [
    { productId: "macaron", qty: 120 },
    { productId: "virgin-mojito", qty: 100 },
  ],
};

describe("processQuote", () => {
  it("accepts a valid request and recomputes the total from the catalogue", () => {
    const result = processQuote(valid, NOW);
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.totalCents).toBe(120 * 150 + 100 * 450);
      expect(result.reference).toMatch(/^KME-[A-Z2-9]{6}$/);
    }
  });

  it("ignores any price sent by the browser", () => {
    const tampered = { ...valid, totalCents: 1, items: [{ productId: "macaron", qty: 12, priceCents: 1 }] };
    const result = processQuote(tampered, NOW);
    expect(result.ok && result.totalCents).toBe(12 * 150);
  });

  it("accepts an empty optional phone and message", () => {
    expect(processQuote({ ...valid, phone: "", message: undefined }, NOW).ok).toBe(true);
  });

  it.each([
    ["name", { name: "A" }, "err.name"],
    ["email", { email: "not-an-email" }, "err.email"],
    ["phone", { phone: "abc" }, "err.phone"],
    ["eventType", { eventType: "funeral-party" }, "err.eventType"],
    ["eventDate", { eventDate: "2026-12-01" }, "err.eventDate"],
    ["eventDate", { eventDate: "12/06/2027" }, "err.eventDate"],
    ["guests", { guests: 5 }, "err.guests"],
    ["guests", { guests: 501 }, "err.guests"],
    ["location", { location: "" }, "err.location"],
    ["message", { message: "x".repeat(1001) }, "err.message"],
    ["items", { items: [] }, "err.items"],
    ["items", { items: [{ productId: "macaron", qty: 3 }] }, "err.items"],
    ["items", { items: [{ productId: "ghost", qty: 50 }] }, "err.items"],
    ["items", { items: [{ productId: "macaron", qty: 12 }, { productId: "macaron", qty: 12 }] }, "err.items"],
  ])("rejects an invalid %s", (field, patch, key) => {
    const result = processQuote({ ...valid, ...patch }, NOW);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.errors[field as keyof typeof result.errors]).toBe(key);
  });

  it("accepts a date exactly 7 days ahead", () => {
    expect(processQuote({ ...valid, eventDate: isoDatePlusDays(NOW, 7) }, NOW).ok).toBe(true);
    expect(processQuote({ ...valid, eventDate: isoDatePlusDays(NOW, 6) }, NOW).ok).toBe(false);
  });

  it("builds references from an unambiguous alphabet", () => {
    expect(makeReference(() => 0)).toBe("KME-AAAAAA");
  });
});

describe("POST /api/quotes", () => {
  const post = (body: string) =>
    POST(new Request("http://localhost/api/quotes", { method: "POST", body }));

  it("returns 201 with a reference for a valid request", async () => {
    const future = { ...valid, eventDate: isoDatePlusDays(new Date(), 30) };
    const res = await post(JSON.stringify(future));
    expect(res.status).toBe(201);
    const json = await res.json();
    expect(json.reference).toMatch(/^KME-/);
    expect(json.totalCents).toBe(63000);
  });

  it("returns 422 with field errors for an invalid request", async () => {
    const res = await post(JSON.stringify({ ...valid, email: "x" }));
    expect(res.status).toBe(422);
    expect((await res.json()).errors.email).toBe("err.email");
  });

  it("returns 400 for malformed JSON and 413 for a huge body", async () => {
    expect((await post("{not json")).status).toBe(400);
    expect((await post("x".repeat(25_000))).status).toBe(413);
  });
});
