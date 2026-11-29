import { describe, expect, it } from "vitest";
import { BOX_PACKAGING_CENTS, boxPriceCents, validateBox } from "@/lib/box";
import { addItem } from "@/lib/cart";
import { getProduct } from "@/lib/catalogue";
import { computeTotals, deliveryFeeCents, leadTimeDays, promoDiscountCents, snapshotLines } from "@/lib/checkout";

describe("box", () => {
  it("accepts a box whose pieces match the size", () => {
    expect(validateBox(12, [{ productId: "macaron", qty: 12 }])).toBeNull();
  });

  it.each([
    [13, [{ productId: "macaron", qty: 13 }], "err.boxSize"],
    [12, [{ productId: "macaron", qty: 10 }], "err.boxCount"],
    [12, [{ productId: "virgin-mojito", qty: 12 }], "err.boxItems"],
    [12, [{ productId: "ghost", qty: 12 }], "err.boxItems"],
    [12, [{ productId: "macaron", qty: 6 }, { productId: "macaron", qty: 6 }], "err.boxItems"],
    [12, [{ productId: "macaron", qty: 0 }, { productId: "samosa", qty: 12 }], "err.boxItems"],
  ])("rejects size %s with %j", (size, items, error) => {
    expect(validateBox(size, items)).toBe(error);
  });

  it("prices = pieces − volume discount + packaging", () => {
    expect(boxPriceCents(12, [{ productId: "macaron", qty: 12 }])).toBe(12 * 150 + BOX_PACKAGING_CENTS[12]);
    // 60 pieces: 5% discount on pieces
    expect(boxPriceCents(60, [{ productId: "macaron", qty: 60 }])).toBe(60 * 150 - 450 + BOX_PACKAGING_CENTS[60]);
    // 100 pieces: 10% discount
    expect(boxPriceCents(100, [{ productId: "macaron", qty: 100 }])).toBe(15000 - 1500 + BOX_PACKAGING_CENTS[100]);
  });
});

describe("checkout", () => {
  const macaron = getProduct("macaron")!;
  const lines = addItem([], macaron, undefined, 100); // 150.00 €

  it("applies percentage, fixed and invalid promo codes", () => {
    expect(promoDiscountCents("bienvenue10", 15000)).toEqual({ discountCents: 1500 });
    expect(promoDiscountCents("KEMATCH20", 15000)).toEqual({ discountCents: 2000 });
    expect(promoDiscountCents("KEMATCH20", 14999).error).toBe("err.promoMin");
    expect(promoDiscountCents("FAKE", 15000).error).toBe("err.promoUnknown");
    expect(promoDiscountCents("", 15000)).toEqual({ discountCents: 0 });
  });

  it("computes delivery fees with free thresholds", () => {
    expect(deliveryFeeCents("pickup", 1000)).toBe(0);
    expect(deliveryFeeCents("brussels", 29999)).toBe(1500);
    expect(deliveryFeeCents("brussels", 30000)).toBe(0);
    expect(deliveryFeeCents("wallonia", 50000)).toBe(4000);
  });

  it("computes the order totals", () => {
    expect(computeTotals(lines, "brussels", "BIENVENUE10")).toEqual({
      subtotalCents: 15000,
      discountCents: 1500,
      deliveryCents: 1500,
      totalCents: 15000,
      promoError: undefined,
    });
  });

  it("uses the slowest product for the lead time", () => {
    expect(leadTimeDays(lines)).toBe(macaron.leadTimeDays);
    const signature = getProduct("kematch-royal-dragon")!;
    expect(leadTimeDays(addItem(lines, signature))).toBe(Math.max(macaron.leadTimeDays, signature.leadTimeDays));
  });

  it("freezes line descriptions and prices for the order history", () => {
    const snap = snapshotLines(lines);
    expect(snap).toEqual([{ label: macaron.name.fr, unitCents: 150, qty: 100, totalCents: 15000 }]);
  });
});
