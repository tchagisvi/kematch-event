import { clientKey, rateLimit } from "@/lib/auth";
import { readJson } from "@/lib/http";
import { notifyOwner, quoteSummary } from "@/lib/notify";
import { processQuote } from "@/lib/quote";
import { getStore } from "@/lib/store";

/**
 * POST /api/quotes — validates a quote request, recomputes the estimate from the catalogue,
 * stores it (Postgres in production) and notifies the owner by email when configured.
 */
export async function POST(request: Request) {
  if (!rateLimit(`quote:${clientKey(request)}`, 10, 10 * 60_000)) {
    return Response.json({ errors: { form: "err.rateLimit" } }, { status: 429 });
  }
  const read = await readJson(request);
  if ("error" in read) return read.error;

  const result = processQuote(read.body);
  if (!result.ok) return Response.json({ errors: result.errors }, { status: 422 });

  try {
    await getStore().saveQuote(result.quote);
  } catch (error) {
    console.error("quote storage failed", error instanceof Error ? error.message : error);
    return Response.json({ errors: { form: "err.storage" } }, { status: 503 });
  }
  const emailed = await notifyOwner(
    `Nouvelle demande de devis ${result.quote.reference}`,
    quoteSummary(result.quote),
    result.quote.contact.email,
  );
  return Response.json(
    {
      reference: result.quote.reference,
      estimatedCents: result.quote.estimatedCents,
      estimate: result.quote.estimate,
      summary: quoteSummary(result.quote),
      emailed,
    },
    { status: 201 },
  );
}
