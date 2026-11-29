import { clientKey, isAdminRequest, rateLimit } from "@/lib/auth";
import { readJson } from "@/lib/http";
import { buildQuotePdf } from "@/lib/quote-pdf";
import { getStore } from "@/lib/store";

const pdfResponse = (bytes: Uint8Array, reference: string, inline: boolean) =>
  new Response(Buffer.from(bytes), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `${inline ? "inline" : "attachment"}; filename="Devis-${reference}-KEMATCH-EVENT.pdf"`,
      "Cache-Control": "no-store",
    },
  });

const options = () => ({
  email: process.env.NEXT_PUBLIC_CONTACT_EMAIL || undefined,
  whatsapp: process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || undefined,
});

/** GET /api/quotes/pdf?ref=KME-… — admin only (session cookie): preview / download any quote. */
export async function GET(request: Request) {
  if (!isAdminRequest(request)) return Response.json({ error: "unauthorized" }, { status: 401 });
  const url = new URL(request.url);
  const reference = (url.searchParams.get("ref") ?? "").trim().toUpperCase();
  const quote = await getStore().findQuote(reference);
  if (!quote) return Response.json({ error: "not_found" }, { status: 404 });
  return pdfResponse(await buildQuotePdf(quote, options()), quote.reference, url.searchParams.get("download") !== "1");
}

/**
 * POST /api/quotes/pdf { reference, email } — the customer downloads the quote once KEMATCH has
 * sent it (status "quoted" or "accepted"). The email must match the request (no data leak).
 */
export async function POST(request: Request) {
  if (!rateLimit(`pdf:${clientKey(request)}`, 20, 10 * 60_000)) {
    return Response.json({ error: "err.rateLimit" }, { status: 429 });
  }
  const read = await readJson(request);
  if ("error" in read) return read.error;
  const { reference, email } = (read.body ?? {}) as Record<string, unknown>;
  if (typeof reference !== "string" || typeof email !== "string") return Response.json({ error: "err.trackNotFound" }, { status: 404 });
  const quote = await getStore().findQuote(reference.trim().toUpperCase());
  if (!quote || quote.contact.email.toLowerCase() !== email.trim().toLowerCase()) {
    return Response.json({ error: "err.trackNotFound" }, { status: 404 });
  }
  if (quote.status !== "quoted" && quote.status !== "accepted") {
    return Response.json({ error: "err.pdfNotReady" }, { status: 409 });
  }
  return pdfResponse(await buildQuotePdf(quote, options()), quote.reference, false);
}
