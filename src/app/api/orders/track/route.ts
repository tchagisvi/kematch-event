import { clientKey, rateLimit } from "@/lib/auth";
import { readJson } from "@/lib/http";
import { publicOrderView } from "@/lib/order";
import { publicQuoteView } from "@/lib/quote";
import { getStore } from "@/lib/store";

const NOT_FOUND = () => Response.json({ error: "err.trackNotFound" }, { status: 404 });

/**
 * POST /api/orders/track { reference, email } — status of an order (KMO-…) or a quote request (KME-…).
 * The email must match; unknown reference and wrong email get the same answer (no data leak).
 */
export async function POST(request: Request) {
  if (!rateLimit(`track:${clientKey(request)}`, 30, 10 * 60_000)) {
    return Response.json({ error: "err.rateLimit" }, { status: 429 });
  }
  const read = await readJson(request);
  if ("error" in read) return read.error;
  const { reference, email } = (read.body ?? {}) as Record<string, unknown>;
  if (typeof reference !== "string" || typeof email !== "string") return NOT_FOUND();

  const ref = reference.trim().toUpperCase();
  const mail = email.trim().toLowerCase();
  const store = getStore();

  if (ref.startsWith("KME-")) {
    const quote = await store.findQuote(ref);
    if (!quote || quote.contact.email.toLowerCase() !== mail) return NOT_FOUND();
    return Response.json({ kind: "quote", quote: publicQuoteView(quote) });
  }

  const order = await store.findOrder(ref);
  if (!order || order.customer.email.toLowerCase() !== mail) return NOT_FOUND();
  return Response.json({ kind: "order", order: publicOrderView(order) });
}
