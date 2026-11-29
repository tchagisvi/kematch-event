import { clientKey, rateLimit } from "@/lib/auth";
import { processContact } from "@/lib/contact";
import { readJson } from "@/lib/http";
import { notifyOwner } from "@/lib/notify";
import { getStore } from "@/lib/store";

/** POST /api/contact — stores a contact message (shown in the admin "Messages" tab) and notifies the owner if configured. */
export async function POST(request: Request) {
  if (!rateLimit(`contact:${clientKey(request)}`, 5, 10 * 60_000)) {
    return Response.json({ errors: { form: "err.rateLimit" } }, { status: 429 });
  }
  const read = await readJson(request);
  if ("error" in read) return read.error;

  const result = processContact(read.body);
  if (!result.ok) return Response.json({ errors: result.errors }, { status: 422 });

  const m = result.message;
  try {
    await getStore().saveMessage(m);
  } catch (error) {
    console.error("message storage failed", error instanceof Error ? error.message : error);
    return Response.json({ errors: { form: "err.storage" } }, { status: 503 });
  }
  await notifyOwner(
    `Nouveau message ${m.reference} (${m.subject})`,
    [`De : ${m.name} <${m.email}>${m.phone ? ` — ${m.phone}` : ""}`, m.orderReference ? `Référence : ${m.orderReference}` : "", "", m.message]
      .filter((l) => l !== undefined)
      .join("\n"),
    m.email,
  );
  return Response.json({ reference: m.reference }, { status: 201 });
}
