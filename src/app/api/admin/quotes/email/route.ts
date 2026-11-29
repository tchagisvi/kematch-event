import { isAdminRequest, unauthorized } from "@/lib/auth";
import { readJson } from "@/lib/http";
import { quoteEmail, sendEmail } from "@/lib/notify";
import { buildQuotePdf, quotePdfLines } from "@/lib/quote-pdf";
import { getStore } from "@/lib/store";

/**
 * POST /api/admin/quotes/email { reference } — admin only. Generates the PDF quote from the SAVED
 * lines and emails it to the customer as an attachment (Resend). Returns { sent, reason?, message? }.
 */
export async function POST(request: Request) {
  if (!isAdminRequest(request)) return unauthorized();
  const read = await readJson(request);
  if ("error" in read) return read.error;
  const { reference } = (read.body ?? {}) as Record<string, unknown>;
  if (typeof reference !== "string") return Response.json({ error: "invalid" }, { status: 422 });

  const quote = await getStore().findQuote(reference.trim().toUpperCase());
  if (!quote) return Response.json({ error: "not_found" }, { status: 404 });
  if (!quote.quoteLines?.length) {
    return Response.json({ sent: false, reason: "no_lines", message: "Enregistrez d'abord le devis détaillé." }, { status: 409 });
  }

  const pdf = await buildQuotePdf(quote, {
    email: process.env.NEXT_PUBLIC_CONTACT_EMAIL || undefined,
    whatsapp: process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || undefined,
  });
  const total = quote.quotedCents ?? quotePdfLines(quote).lines.reduce((s, l) => s + l.amountCents, 0);
  const content = quoteEmail(quote, total);
  const result = await sendEmail({
    to: quote.contact.email,
    ...content,
    replyTo: process.env.NOTIFY_EMAIL || process.env.NEXT_PUBLIC_CONTACT_EMAIL || undefined,
    attachments: [{ filename: `Devis-${quote.reference}-KEMATCH-EVENT.pdf`, content: pdf }],
  });
  return Response.json(result, { status: result.sent ? 200 : result.reason === "not_configured" ? 503 : 502 });
}
