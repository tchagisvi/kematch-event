import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { POST as emailQuote } from "@/app/api/admin/quotes/email/route";
import { PATCH as adminPatch } from "@/app/api/admin/data/route";
import { POST as postQuote } from "@/app/api/quotes/route";
import { createSessionToken } from "@/lib/auth";
import { quoteEmail, sendEmail } from "@/lib/notify";
import { createMemoryStore, setStore } from "@/lib/store";
import { isoDatePlusDays } from "@/lib/validation";
import { validQuote } from "./fixtures";

const req = (body: unknown, headers: Record<string, string> = {}) =>
  new Request("http://localhost/api", { method: "POST", headers: { "x-forwarded-for": Math.random().toString(), ...headers }, body: JSON.stringify(body) });
const cookie = () => ({ cookie: `kme_admin=${createSessionToken()}` });

beforeEach(() => {
  setStore(createMemoryStore());
  vi.stubEnv("ADMIN_PASSWORD", "test-admin-password");
  vi.stubEnv("RESEND_API_KEY", "");
  vi.stubEnv("EMAIL_FROM", "");
});
afterEach(() => vi.unstubAllGlobals());

async function sentQuote() {
  const { reference } = await (await postQuote(req({ ...validQuote, eventDate: isoDatePlusDays(new Date(), 60) }))).json();
  await adminPatch(req({ type: "quote", reference, status: "quoted", lines: [{ label: "Formule Prestige", amountCents: 504000 }, { label: "Main d'œuvre", amountCents: 30000 }] }, cookie()));
  return reference as string;
}

describe("sendEmail (Resend)", () => {
  it("reports not_configured without an API key", async () => {
    expect(await sendEmail({ to: "a@example.com", subject: "s", text: "t" })).toEqual({ sent: false, reason: "not_configured" });
  });

  it("posts to Resend with the attachment in base64 and returns Resend's error message", async () => {
    vi.stubEnv("RESEND_API_KEY", "re_test");
    const fetchMock = vi.fn(async () => new Response(JSON.stringify({ message: "You can only send testing emails to your own email address" }), { status: 403 }));
    vi.stubGlobal("fetch", fetchMock);
    const r = await sendEmail({ to: "client@example.com", subject: "Devis", text: "Bonjour", attachments: [{ filename: "devis.pdf", content: new Uint8Array([37, 80, 68, 70]) }] });
    expect(r).toEqual({ sent: false, reason: "rejected", message: "You can only send testing emails to your own email address" });
    const [, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    const body = JSON.parse(String(init.body));
    expect(body.from).toBe("KEMATCH EVENT <onboarding@resend.dev>");
    expect(body.attachments).toEqual([{ filename: "devis.pdf", content: "JVBERg==" }]);
  });
});

describe("POST /api/admin/quotes/email", () => {
  it("is admin only", async () => {
    expect((await emailQuote(req({ reference: "KME-AAAAAA" }))).status).toBe(401);
  });

  it("refuses a quote without saved lines", async () => {
    const { reference } = await (await postQuote(req({ ...validQuote, eventDate: isoDatePlusDays(new Date(), 60) }))).json();
    const res = await emailQuote(req({ reference }, cookie()));
    expect(res.status).toBe(409);
  });

  it("explains when Resend is not configured", async () => {
    const reference = await sentQuote();
    const res = await emailQuote(req({ reference }, cookie()));
    expect(res.status).toBe(503);
    expect(await res.json()).toMatchObject({ sent: false, reason: "not_configured" });
  });

  it("sends the PDF to the customer's email when configured", async () => {
    const reference = await sentQuote();
    vi.stubEnv("RESEND_API_KEY", "re_test");
    vi.stubEnv("EMAIL_FROM", "KEMATCH EVENT <devis@kematch-event.be>");
    const fetchMock = vi.fn(async () => new Response(JSON.stringify({ id: "email_123" }), { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);
    const res = await emailQuote(req({ reference }, cookie()));
    expect(await res.json()).toEqual({ sent: true, id: "email_123" });
    const body = JSON.parse(String((fetchMock.mock.calls[0] as unknown as [string, RequestInit])[1].body));
    expect(body.to).toEqual(["awa@example.com"]);
    expect(body.from).toBe("KEMATCH EVENT <devis@kematch-event.be>");
    expect(body.subject).toContain(reference);
    expect(body.attachments[0].filename).toBe(`Devis-${reference}-KEMATCH-EVENT.pdf`);
    expect(Buffer.from(body.attachments[0].content, "base64").subarray(0, 5).toString()).toBe("%PDF-");
  });
});

describe("quoteEmail", () => {
  it("builds a branded, escaped email with the total", () => {
    const e = quoteEmail({ reference: "KME-ABCDEF", eventDate: "2027-06-12", adminNote: "<b>Merci</b>", contact: { name: "Awa", email: "a@x.be", phone: "" } } as never, 534000);
    expect(e.subject).toBe("Votre devis KEMATCH EVENT KME-ABCDEF");
    expect(e.html).toContain("&lt;b&gt;Merci&lt;/b&gt;");
    expect(e.text).toContain("12/06/2027");
    expect(e.text.replace(/\s/g, " ")).toContain("5 340,00 €");
  });
});
