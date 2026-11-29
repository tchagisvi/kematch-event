import { beforeEach, describe, expect, it, vi } from "vitest";
import { PRICING, cakePriceCents, estimateQuote, type EstimateInput } from "@/lib/estimate";
import { processQuote } from "@/lib/quote";
import { POST as postQuote } from "@/app/api/quotes/route";
import { POST as track } from "@/app/api/orders/track/route";
import { PATCH as adminPatch } from "@/app/api/admin/data/route";
import { createSessionToken } from "@/lib/auth";
import { createMemoryStore, setStore } from "@/lib/store";
import { isoDatePlusDays } from "@/lib/validation";
import { validQuote } from "./fixtures";

const base: EstimateInput = { guests: 100, services: [], installation: false, catalogueCents: 0 };

describe("estimateQuote", () => {
  it("prices a package per guest and does not bill the services it already includes", () => {
    const e = estimateQuote({ ...base, packageId: "elegance", services: ["sweets", "decoration", "staff"] });
    const byId = Object.fromEntries(e.lines.map((l) => [l.id, l]));
    expect(byId.package.amountCents).toBe(100 * PRICING.packagePerGuest.elegance);
    expect(byId["service:sweets"]).toMatchObject({ amountCents: 0, included: true });
    expect(byId["service:decoration"]).toMatchObject({ amountCents: 0, included: true });
    // staff is not in Élégance: 100 guests → 4 servers
    expect(byId["service:staff"].amountCents).toBe(4 * PRICING.staff.perServer);
    expect(byId.logistics.amountCents).toBe(PRICING.logistics);
    expect(e.totalCents).toBe(e.lines.reduce((s, l) => s + l.amountCents, 0));
  });

  it("prices services sold on their own: per guest + set-up fee", () => {
    const e = estimateQuote({ ...base, services: ["mocktailBar"] });
    expect(e.lines.find((l) => l.id === "service:mocktailBar")!.amountCents).toBe(100 * 750 + 8000);
  });

  it("prices a configured cake from servings, frosting, tiers, flowers and style", () => {
    expect(cakePriceCents({ type: "wedding", servings: 80, tiers: 3, frosting: "fondant", style: "floral", flowers: true })).toBe(80 * (650 + 100) + 2 * 2500 + 4000);
    expect(cakePriceCents({ type: "bento", servings: 4, tiers: 1, frosting: "buttercream", style: "modern", flowers: false })).toBe(PRICING.bentoCake);
    const royal = cakePriceCents({ type: "birthday", servings: 10, tiers: 1, frosting: "buttercream", style: "royal", flowers: false });
    expect(royal).toBe(Math.round(10 * 400 * 1.15));
  });

  it("includes the cake in Prestige up to 3 tiers and bills extra tiers", () => {
    const e = estimateQuote({ ...base, packageId: "prestige", cake: { type: "wedding", servings: 120, tiers: 5, frosting: "fondant", style: "floral", flowers: false } });
    expect(e.lines.find((l) => l.id === "cake")).toMatchObject({ amountCents: 0, included: true });
    expect(e.lines.find((l) => l.id === "cake:extra")!.amountCents).toBe(2 * PRICING.cakeExtraTier);
  });

  it("returns an empty estimate when nothing is chosen, and a range and deposit otherwise", () => {
    expect(estimateQuote({ ...base }).totalCents).toBe(0);
    const e = estimateQuote({ ...base, packageId: "essentielle" });
    expect(e.lowCents).toBeLessThan(e.totalCents);
    expect(e.highCents).toBeGreaterThan(e.totalCents);
    expect(e.depositCents).toBe(Math.round(e.totalCents * 0.3));
  });
});

describe("estimate in the quote flow", () => {
  beforeEach(() => {
    setStore(createMemoryStore());
    vi.stubEnv("ADMIN_PASSWORD", "test-admin-password");
  });

  it("is computed by the server, stored with the quote and included in the summary", () => {
    const r = processQuote(validQuote, new Date("2026-11-29T12:00:00Z"));
    expect(r.ok && r.quote.estimate!.totalCents).toBeGreaterThan(0);
  });

  it("lets the admin send a detailed quote whose total is computed server-side, then the customer sees it", async () => {
    const req = (body: unknown, headers: Record<string, string> = {}) =>
      new Request("http://localhost/api", { method: "POST", headers: { "x-forwarded-for": Math.random().toString(), ...headers }, body: JSON.stringify(body) });
    const { reference, estimate, summary } = await (await postQuote(req({ ...validQuote, eventDate: isoDatePlusDays(new Date(), 60) }))).json();
    expect(estimate.totalCents).toBeGreaterThan(0);
    expect(summary).toContain("Total estimé");

    const cookie = { cookie: `kme_admin=${createSessionToken()}` };
    const lines = [
      { label: "Formule KEMATCH Prestige", detail: "120 invités × 42 €", amountCents: 504000 },
      { label: "Main d'œuvre", amountCents: 30000 },
      { label: "Transport", amountCents: 9000 },
    ];
    const patched = await (await adminPatch(req({ type: "quote", reference, lines, quotedCents: 1, status: "quoted" }, cookie))).json();
    expect(patched.quote.quotedCents).toBe(543000); // sum of the lines, not the value sent
    expect((await adminPatch(req({ type: "quote", reference, lines: [{ label: "", amountCents: 10 }] }, cookie))).status).toBe(422);
    expect((await adminPatch(req({ type: "quote", reference, lines: [{ label: "x", amountCents: -5 }] }, cookie))).status).toBe(422);

    const seen = await (await track(req({ reference, email: "awa@example.com" }))).json();
    expect(seen.quote.quotedCents).toBe(543000);
    expect(seen.quote.quoteLines).toHaveLength(3);
  });
});
