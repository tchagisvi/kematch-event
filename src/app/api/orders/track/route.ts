import { clientKey, rateLimit } from "@/lib/auth";
import { readJson } from "@/lib/http";
import { publicOrderView } from "@/lib/order";
import { getStore } from "@/lib/store";

/** POST /api/orders/track { reference, email } — order status for the customer. */
export async function POST(request: Request) {
  if (!rateLimit(`track:${clientKey(request)}`, 30, 10 * 60_000)) {
    return Response.json({ error: "err.rateLimit" }, { status: 429 });
  }
  const read = await readJson(request);
  if ("error" in read) return read.error;
  const { reference, email } = (read.body ?? {}) as Record<string, unknown>;
  if (typeof reference !== "string" || typeof email !== "string") {
    return Response.json({ error: "err.trackNotFound" }, { status: 404 });
  }
  const order = await getStore().findOrder(reference.trim().toUpperCase());
  // Same answer for "unknown reference" and "wrong email": no information leak.
  if (!order || order.customer.email.toLowerCase() !== email.trim().toLowerCase()) {
    return Response.json({ error: "err.trackNotFound" }, { status: 404 });
  }
  return Response.json({ order: publicOrderView(order) });
}
