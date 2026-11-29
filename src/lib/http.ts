const MAX_BODY_BYTES = 50_000;

/** Reads a JSON body with a size limit. Returns a Response on error. */
export async function readJson(request: Request): Promise<{ body: unknown } | { error: Response }> {
  const text = await request.text();
  if (text.length > MAX_BODY_BYTES) {
    return { error: Response.json({ errors: { form: "err.generic" } }, { status: 413 }) };
  }
  try {
    return { body: JSON.parse(text) };
  } catch {
    return { error: Response.json({ errors: { form: "err.generic" } }, { status: 400 }) };
  }
}
