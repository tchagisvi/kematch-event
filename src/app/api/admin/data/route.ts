import { isAdminRequest, unauthorized } from "@/lib/auth";
import { MESSAGE_STATUSES, type MessageStatus } from "@/lib/contact";
import { sumLines, type QuoteLine } from "@/lib/estimate";
import { z } from "zod";

const quoteLinesSchema = z
  .array(
    z.object({
      label: z.string().trim().min(1).max(120),
      detail: z.string().trim().max(200).optional(),
      amountCents: z.number().int().min(0).max(10_000_000),
    }),
  )
  .max(40);
import { readJson } from "@/lib/http";
import { ORDER_STATUSES, type OrderStatus } from "@/lib/order";
import { QUOTE_STATUSES, type QuoteStatus } from "@/lib/quote";
import { computeStats } from "@/lib/stats";
import { getStore } from "@/lib/store";

/** GET — orders, quotes and indicators for the dashboard (admin only). */
export async function GET(request: Request) {
  if (!isAdminRequest(request)) return unauthorized();
  const store = getStore();
  const [orders, quotes, messages] = await Promise.all([store.listOrders(), store.listQuotes(), store.listMessages()]);
  return Response.json(
    { orders, quotes, messages, stats: computeStats(orders, quotes), storage: store.kind },
    { headers: { "Cache-Control": "no-store" } },
  );
}

/**
 * PATCH — update an order status or a quote (status, quoted amount, note). Admin only.
 * Body: { type: "order", reference, status } | { type: "quote", reference, status?, quotedCents?, adminNote? }
 */
export async function PATCH(request: Request) {
  if (!isAdminRequest(request)) return unauthorized();
  const read = await readJson(request);
  if ("error" in read) return read.error;
  const body = (read.body ?? {}) as Record<string, unknown>;
  const store = getStore();

  if (body.type === "order") {
    if (typeof body.reference !== "string" || !ORDER_STATUSES.includes(body.status as OrderStatus)) {
      return Response.json({ error: "invalid" }, { status: 422 });
    }
    const order = await store.updateOrderStatus(body.reference, body.status as OrderStatus);
    return order ? Response.json({ order }) : Response.json({ error: "not_found" }, { status: 404 });
  }

  if (body.type === "message") {
    if (typeof body.reference !== "string" || !MESSAGE_STATUSES.includes(body.status as MessageStatus)) {
      return Response.json({ error: "invalid" }, { status: 422 });
    }
    const message = await store.updateMessageStatus(body.reference, body.status as MessageStatus);
    return message ? Response.json({ message }) : Response.json({ error: "not_found" }, { status: 404 });
  }

  if (body.type === "quote") {
    if (typeof body.reference !== "string") return Response.json({ error: "invalid" }, { status: 422 });
    const status = body.status === undefined ? undefined : (body.status as QuoteStatus);
    if (status !== undefined && !QUOTE_STATUSES.includes(status)) {
      return Response.json({ error: "invalid" }, { status: 422 });
    }
    const quotedCents = body.quotedCents;
    if (
      quotedCents !== undefined &&
      quotedCents !== null &&
      (!Number.isInteger(quotedCents) || (quotedCents as number) < 0 || (quotedCents as number) > 100_000_000)
    ) {
      return Response.json({ error: "invalid" }, { status: 422 });
    }
    const adminNote = typeof body.adminNote === "string" ? body.adminNote.slice(0, 1000) : undefined;

    // Detailed quote lines: when sent, the quoted amount is ALWAYS their sum (computed here).
    let quoteLines: QuoteLine[] | undefined;
    if (body.lines !== undefined) {
      const parsed = quoteLinesSchema.safeParse(body.lines);
      if (!parsed.success) return Response.json({ error: "invalid" }, { status: 422 });
      quoteLines = parsed.data;
    }
    const quote = await store.updateQuote(body.reference, {
      status,
      quotedCents: quoteLines ? sumLines(quoteLines) : (quotedCents as number | null | undefined),
      adminNote,
      quoteLines,
    });
    return quote ? Response.json({ quote }) : Response.json({ error: "not_found" }, { status: 404 });
  }

  return Response.json({ error: "invalid" }, { status: 422 });
}
