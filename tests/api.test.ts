import { beforeEach, describe, expect, it, vi } from "vitest";
import { POST as postQuote } from "@/app/api/quotes/route";
import { POST as postOrder } from "@/app/api/orders/route";
import { POST as track } from "@/app/api/orders/track/route";
import { DELETE as logout, GET as session, POST as login } from "@/app/api/admin/session/route";
import { GET as adminData, PATCH as adminPatch } from "@/app/api/admin/data/route";
import { createSessionToken, verifySessionToken } from "@/lib/auth";
import { createMemoryStore, setStore } from "@/lib/store";
import { isoDatePlusDays } from "@/lib/validation";
import { validOrder, validQuote } from "./fixtures";

const json = (body: unknown, headers: Record<string, string> = {}) =>
  new Request("http://localhost/api", {
    method: "POST",
    headers: { "x-forwarded-for": Math.random().toString(), ...headers },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });

const futureOrder = { ...validOrder, date: isoDatePlusDays(new Date(), 10) };
const futureQuote = { ...validQuote, eventDate: isoDatePlusDays(new Date(), 60) };

beforeEach(() => {
  setStore(createMemoryStore());
  vi.stubEnv("ADMIN_PASSWORD", "test-admin-password");
  vi.stubEnv("RESEND_API_KEY", "");
});

describe("public API", () => {
  it("stores a quote and returns a WhatsApp-ready summary", async () => {
    const res = await postQuote(json(futureQuote));
    expect(res.status).toBe(201);
    const body = await res.json();
    expect(body.reference).toMatch(/^KME-/);
    expect(body.summary).toContain(body.reference);
    expect(body.emailed).toBe(false);
  });

  it("rejects invalid quotes with 422 and malformed JSON with 400", async () => {
    expect((await postQuote(json({ ...futureQuote, contact: { name: "x" } }))).status).toBe(422);
    expect((await postQuote(json("{nope"))).status).toBe(400);
  });

  it("stores an order, then the customer can track it with the right email only", async () => {
    const res = await postOrder(json(futureOrder));
    expect(res.status).toBe(201);
    const { order } = await res.json();
    expect(order.totals.totalCents).toBe(5100);
    expect(order).not.toHaveProperty("customer"); // public view only

    const ok = await track(json({ reference: order.reference.toLowerCase(), email: "AWA@example.com" }));
    expect(ok.status).toBe(200);
    expect((await ok.json()).order.status).toBe("pending");

    expect((await track(json({ reference: order.reference, email: "other@example.com" }))).status).toBe(404);
    expect((await track(json({ reference: "KMO-NOPE00", email: "awa@example.com" }))).status).toBe(404);
  });
});

describe("tracking a quote request", () => {
  it("finds a KME- quote with the right email, shows the quoted amount only once quoted", async () => {
    const { reference, summary } = await (await postQuote(json(futureQuote))).json();
    // readable French labels in the WhatsApp/email summary
    expect(summary).toContain("Mariage");
    expect(summary).toContain("KEMATCH Prestige");
    expect(summary).not.toContain("wedding");

    const res = await track(json({ reference: reference.toLowerCase(), email: "awa@example.com" }));
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.kind).toBe("quote");
    expect(body.quote).toMatchObject({ reference, status: "pending", guests: 120 });
    expect(body.quote).not.toHaveProperty("contact");
    expect(body.quote.quotedCents).toBeUndefined();

    const cookie = { cookie: `kme_admin=${createSessionToken()}` };
    await adminPatch(json({ type: "quote", reference, status: "quoted", quotedCents: 350000, adminNote: "secret" }, cookie));
    const after = await (await track(json({ reference, email: "awa@example.com" }))).json();
    expect(after.quote).toMatchObject({ status: "quoted", quotedCents: 350000 });
    expect(after.quote).not.toHaveProperty("adminNote");

    expect((await track(json({ reference, email: "other@example.com" }))).status).toBe(404);
  });
});

describe("admin API", () => {
  it("refuses data without a session", async () => {
    expect((await adminData(new Request("http://localhost/api/admin/data"))).status).toBe(401);
    expect((await adminPatch(json({ type: "order" }))).status).toBe(401);
  });

  it("logs in with the right password only and sets an HttpOnly cookie", async () => {
    expect((await login(json({ password: "wrong" }, { "x-forwarded-for": "1.1.1.1" }))).status).toBe(401);
    const res = await login(json({ password: "test-admin-password" }, { "x-forwarded-for": "2.2.2.2" }));
    expect(res.status).toBe(200);
    expect(res.headers.get("set-cookie")).toMatch(/kme_admin=.+HttpOnly; SameSite=Strict/);
    expect((await logout()).headers.get("set-cookie")).toContain("Max-Age=0");
  });

  it("marks the cookie Secure only over HTTPS (so Docker on http://localhost works)", async () => {
    const http = await login(new Request("http://localhost/api/admin/session", { method: "POST", headers: { "x-forwarded-for": "3.3.3.3" }, body: JSON.stringify({ password: "test-admin-password" }) }));
    expect(http.headers.get("set-cookie")).not.toContain("Secure");
    const https = await login(new Request("http://internal/api/admin/session", { method: "POST", headers: { "x-forwarded-for": "4.4.4.4", "x-forwarded-proto": "https" }, body: JSON.stringify({ password: "test-admin-password" }) }));
    expect(https.headers.get("set-cookie")).toContain("; Secure");
  });

  it("rate-limits login attempts", async () => {
    const ip = { "x-forwarded-for": "9.9.9.9" };
    for (let i = 0; i < 5; i++) await login(json({ password: "wrong" }, ip));
    expect((await login(json({ password: "test-admin-password" }, ip))).status).toBe(429);
  });

  it("lists data, computes stats and updates statuses with a valid session", async () => {
    await postOrder(json(futureOrder));
    await postQuote(json(futureQuote));
    const cookie = { cookie: `kme_admin=${createSessionToken()}` };

    const res = await adminData(new Request("http://localhost/api/admin/data", { headers: cookie }));
    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data.orders).toHaveLength(1);
    expect(data.quotes).toHaveLength(1);
    expect(data.stats.totalSalesCents).toBe(5100);
    expect(data.stats.pendingQuotes).toBe(1);

    const ref = data.orders[0].reference;
    const patched = await adminPatch(json({ type: "order", reference: ref, status: "confirmed" }, cookie));
    expect((await patched.json()).order.status).toBe("confirmed");
    expect((await adminPatch(json({ type: "order", reference: ref, status: "paid" }, cookie))).status).toBe(422);

    const qref = data.quotes[0].reference;
    const q = await adminPatch(json({ type: "quote", reference: qref, status: "quoted", quotedCents: 450000, adminNote: "Formule Prestige" }, cookie));
    expect((await q.json()).quote).toMatchObject({ status: "quoted", quotedCents: 450000 });
    expect((await adminPatch(json({ type: "quote", reference: qref, quotedCents: -5 }, cookie))).status).toBe(422);
  });

  it("reports the session state", async () => {
    const res = await session(new Request("http://localhost/api/admin/session"));
    expect(await res.json()).toMatchObject({ authenticated: false, configured: true, storage: "memory" });
  });
});

describe("session tokens", () => {
  it("expire and cannot be forged", () => {
    vi.stubEnv("ADMIN_PASSWORD", "test-admin-password");
    const now = Date.now();
    const token = createSessionToken(now);
    expect(verifySessionToken(token, now)).toBe(true);
    expect(verifySessionToken(token, now + 9 * 3600_000)).toBe(false);
    const [exp] = token.split(".");
    expect(verifySessionToken(`${Number(exp) + 99999}.${token.split(".")[1]}`, now)).toBe(false);
    expect(verifySessionToken("garbage", now)).toBe(false);
  });
});
