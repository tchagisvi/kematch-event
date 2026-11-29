import { clientKey, rateLimit } from "@/lib/auth";
import { readJson } from "@/lib/http";
import { notifyOwner, orderSummary } from "@/lib/notify";
import { processOrder, publicOrderView } from "@/lib/order";
import { getStore } from "@/lib/store";

/**
 * POST /api/orders — validates the cart and checkout details, computes prices, discount,
 * delivery fee and lead time on the server, stores the order with status "pending".
 * No online payment in this version: payment is arranged when KEMATCH confirms the order.
 */
export async function POST(request: Request) {
  if (!rateLimit(`order:${clientKey(request)}`, 10, 10 * 60_000)) {
    return Response.json({ errors: { form: "err.rateLimit" } }, { status: 429 });
  }
  const read = await readJson(request);
  if ("error" in read) return read.error;

  const result = processOrder(read.body);
  if (!result.ok) return Response.json({ errors: result.errors }, { status: 422 });

  try {
    await getStore().saveOrder(result.order);
  } catch (error) {
    console.error("order storage failed", error instanceof Error ? error.message : error);
    return Response.json({ errors: { form: "err.storage" } }, { status: 503 });
  }
  const emailed = await notifyOwner(
    `Nouvelle commande ${result.order.reference}`,
    orderSummary(result.order),
    result.order.customer.email,
  );
  return Response.json(
    { order: publicOrderView(result.order), summary: orderSummary(result.order), emailed },
    { status: 201 },
  );
}
