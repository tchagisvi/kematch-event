import { processQuote } from "@/lib/quote";

const MAX_BODY_BYTES = 20_000;

/**
 * POST /api/quotes — validates a quote request and returns a reference and the
 * server-computed total. MVP: nothing is stored server-side (database = backlog US-05).
 */
export async function POST(request: Request) {
  const text = await request.text();
  if (text.length > MAX_BODY_BYTES) {
    return Response.json({ errors: { items: "err.generic" } }, { status: 413 });
  }

  let body: unknown;
  try {
    body = JSON.parse(text);
  } catch {
    return Response.json({ errors: { items: "err.generic" } }, { status: 400 });
  }

  const result = processQuote(body);
  if (!result.ok) {
    return Response.json({ errors: result.errors }, { status: 422 });
  }
  return Response.json(
    { reference: result.reference, totalCents: result.totalCents },
    { status: 201 },
  );
}
