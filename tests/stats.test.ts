import { describe, expect, it } from "vitest";
import { processOrder, type OrderRecord } from "@/lib/order";
import { processQuote, type QuoteRecord } from "@/lib/quote";
import { computeHistory, computeStats, quoteConversionPercent } from "@/lib/stats";
import { validOrder, validQuote } from "./fixtures";

const NOW = new Date("2026-11-29T12:00:00Z");
const order = (patch: Partial<OrderRecord> = {}): OrderRecord => {
  const r = processOrder(validOrder, NOW);
  if (!r.ok) throw new Error("fixture");
  return { ...r.order, ...patch };
};
const quote = (patch: Partial<QuoteRecord> = {}): QuoteRecord => {
  const r = processQuote(validQuote, NOW);
  if (!r.ok) throw new Error("fixture");
  return { ...r.quote, ...patch };
};

describe("history", () => {
  it("returns the last 6 months, oldest first, including empty months", () => {
    const h = computeHistory([], [], NOW);
    expect(h.map((m) => m.month)).toEqual(["2026-06", "2026-07", "2026-08", "2026-09", "2026-10", "2026-11"]);
    expect(h.every((m) => m.revenueCents === 0 && m.orders === 0 && m.quotes === 0)).toBe(true);
  });

  it("buckets orders and quotes by creation month and ignores cancelled orders and older months", () => {
    const h = computeHistory(
      [
        order({ createdAt: "2026-11-02T10:00:00Z" }),
        order({ createdAt: "2026-09-15T10:00:00Z" }),
        order({ createdAt: "2026-11-03T10:00:00Z", status: "cancelled" }),
        order({ createdAt: "2025-01-01T10:00:00Z" }),
      ],
      [quote({ createdAt: "2026-11-05T10:00:00Z", status: "accepted" }), quote({ createdAt: "2026-10-05T10:00:00Z" })],
      NOW,
    );
    const nov = h.find((m) => m.month === "2026-11")!;
    expect(nov).toMatchObject({ orders: 1, revenueCents: 5100, quotes: 1, acceptedQuotes: 1 });
    expect(h.find((m) => m.month === "2026-09")!.orders).toBe(1);
    expect(h.find((m) => m.month === "2026-10")!.quotes).toBe(1);
  });

  it("computes the quote acceptance rate on answered quotes only", () => {
    expect(quoteConversionPercent([quote()])).toBeNull();
    expect(quoteConversionPercent([quote({ status: "accepted" }), quote({ status: "rejected" }), quote({ status: "quoted" }), quote()])).toBe(33);
  });
});

describe("computeStats", () => {
  it("returns zeros with no data", () => {
    const s = computeStats([], [], NOW);
    expect(s).toMatchObject({ totalSalesCents: 0, orderCount: 0, averageOrderCents: 0, pendingQuotes: 0 });
  });

  it("ignores cancelled orders in sales and computes the average", () => {
    const s = computeStats([order(), order(), order({ status: "cancelled" })], [], NOW);
    expect(s.totalSalesCents).toBe(10200);
    expect(s.orderCount).toBe(2);
    expect(s.averageOrderCents).toBe(5100);
    expect(s.statusDistribution.cancelled).toBe(1);
    expect(s.topProducts[0].qty).toBe(48);
  });

  it("counts pending quotes and lists upcoming events", () => {
    const s = computeStats([order()], [quote(), quote({ status: "accepted" }), quote({ status: "rejected" })], NOW);
    expect(s.pendingQuotes).toBe(1);
    expect(s.upcomingEvents.map((e) => e.kind)).toEqual(["order", "quote"]);
  });
});
