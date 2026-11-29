import { describe, expect, it } from "vitest";
import { processOrder, type OrderRecord } from "@/lib/order";
import { processQuote, type QuoteRecord } from "@/lib/quote";
import { computeStats } from "@/lib/stats";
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
