import { ORDER_STATUSES, type OrderRecord, type OrderStatus } from "./order";
import type { QuoteRecord } from "./quote";

export interface DashboardStats {
  totalSalesCents: number;
  monthRevenueCents: number;
  orderCount: number;
  averageOrderCents: number;
  pendingQuotes: number;
  quoteCount: number;
  upcomingEvents: { reference: string; date: string; label: string; kind: "order" | "quote" }[];
  topProducts: { label: string; qty: number }[];
  statusDistribution: Record<OrderStatus, number>;
  history: MonthStats[];
  conversionPercent: number | null;
}

export interface MonthStats {
  month: string; // YYYY-MM
  revenueCents: number;
  orders: number;
  quotes: number;
  acceptedQuotes: number;
}

/** Last `months` calendar months (oldest first), including empty months. Cancelled orders are excluded. */
export function computeHistory(
  orders: OrderRecord[],
  quotes: QuoteRecord[],
  now: Date = new Date(),
  months = 6,
): MonthStats[] {
  const buckets: MonthStats[] = [];
  for (let i = months - 1; i >= 0; i--) {
    const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - i, 1));
    buckets.push({ month: d.toISOString().slice(0, 7), revenueCents: 0, orders: 0, quotes: 0, acceptedQuotes: 0 });
  }
  const byMonth = new Map(buckets.map((b) => [b.month, b]));
  for (const o of orders) {
    const b = byMonth.get(o.createdAt.slice(0, 7));
    if (!b || o.status === "cancelled") continue;
    b.orders += 1;
    b.revenueCents += o.totals.totalCents;
  }
  for (const q of quotes) {
    const b = byMonth.get(q.createdAt.slice(0, 7));
    if (!b) continue;
    b.quotes += 1;
    if (q.status === "accepted") b.acceptedQuotes += 1;
  }
  return buckets;
}

/** Share of answered quotes (quoted, accepted or rejected) that were accepted, in %. Null when none answered. */
export function quoteConversionPercent(quotes: QuoteRecord[]): number | null {
  const answered = quotes.filter((q) => q.status === "accepted" || q.status === "rejected" || q.status === "quoted");
  if (!answered.length) return null;
  return Math.round((quotes.filter((q) => q.status === "accepted").length / answered.length) * 100);
}

/** All indicators are computed from real stored records — never from fake numbers. */
export function computeStats(orders: OrderRecord[], quotes: QuoteRecord[], now: Date = new Date()): DashboardStats {
  const valid = orders.filter((o) => o.status !== "cancelled");
  const totalSalesCents = valid.reduce((s, o) => s + o.totals.totalCents, 0);
  const month = now.toISOString().slice(0, 7);
  const monthRevenueCents = valid
    .filter((o) => o.createdAt.slice(0, 7) === month)
    .reduce((s, o) => s + o.totals.totalCents, 0);

  const productQty = new Map<string, number>();
  for (const o of valid) for (const l of o.lines) productQty.set(l.label, (productQty.get(l.label) ?? 0) + l.qty);
  const topProducts = [...productQty.entries()]
    .map(([label, qty]) => ({ label, qty }))
    .sort((a, b) => b.qty - a.qty)
    .slice(0, 5);

  const statusDistribution = Object.fromEntries(ORDER_STATUSES.map((s) => [s, 0])) as Record<OrderStatus, number>;
  for (const o of orders) statusDistribution[o.status] += 1;

  const today = now.toISOString().slice(0, 10);
  const upcomingEvents = [
    ...valid
      .filter((o) => o.date >= today && o.status !== "completed")
      .map((o) => ({ reference: o.reference, date: o.date, label: o.customer.name, kind: "order" as const })),
    ...quotes
      .filter((q) => q.eventDate >= today && (q.status === "quoted" || q.status === "accepted"))
      .map((q) => ({ reference: q.reference, date: q.eventDate, label: `${q.eventType} · ${q.contact.name}`, kind: "quote" as const })),
  ]
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(0, 8);

  return {
    totalSalesCents,
    monthRevenueCents,
    orderCount: valid.length,
    averageOrderCents: valid.length ? Math.round(totalSalesCents / valid.length) : 0,
    pendingQuotes: quotes.filter((q) => q.status === "pending" || q.status === "under_review").length,
    quoteCount: quotes.length,
    upcomingEvents,
    topProducts,
    statusDistribution,
    history: computeHistory(orders, quotes, now),
    conversionPercent: quoteConversionPercent(quotes),
  };
}
