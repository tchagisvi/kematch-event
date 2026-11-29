import { beforeEach, describe, expect, it, vi } from "vitest";
import { POST as postContact } from "@/app/api/contact/route";
import { GET as adminData, PATCH as adminPatch } from "@/app/api/admin/data/route";
import { createSessionToken } from "@/lib/auth";
import { processContact } from "@/lib/contact";
import { configuredSocialLinks } from "@/lib/social";
import { createMemoryStore, setStore } from "@/lib/store";

const valid = {
  name: "Awa Diallo",
  email: "awa@example.com",
  phone: "",
  subject: "question",
  orderReference: "",
  message: "Bonjour, faites-vous des mignardises sans lactose ?",
  consent: true,
  website: "",
};

const req = (body: unknown, headers: Record<string, string> = {}) =>
  new Request("http://localhost/api", {
    method: "POST",
    headers: { "x-forwarded-for": Math.random().toString(), ...headers },
    body: JSON.stringify(body),
  });

beforeEach(() => {
  setStore(createMemoryStore());
  vi.stubEnv("ADMIN_PASSWORD", "test-admin-password");
  vi.stubEnv("RESEND_API_KEY", "");
});

describe("processContact", () => {
  it("accepts a valid message and gives it a KMM- reference", () => {
    const r = processContact(valid);
    expect(r.ok && r.message.reference).toMatch(/^KMM-[A-Z2-9]{6}$/);
    expect(r.ok && r.message.status).toBe("new");
  });

  it("normalises an order/quote reference", () => {
    const r = processContact({ ...valid, subject: "order", orderReference: "kmo-abcdef" });
    expect(r.ok && r.message.orderReference).toBe("KMO-ABCDEF");
  });

  it.each([
    ["subject", { subject: "spam" }, "err.subject"],
    ["message", { message: "court" }, "err.contactMessage"],
    ["message", { message: "x".repeat(2001) }, "err.contactMessage"],
    ["consent", { consent: false }, "err.consent"],
    ["orderReference", { orderReference: "123" }, "err.reference"],
    ["email", { email: "nope" }, "err.email"],
    ["website", { website: "http://spam.example" }, "err.generic"],
  ])("rejects an invalid %s", (field, patch, key) => {
    const r = processContact({ ...valid, ...patch });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.errors[field]).toBe(key);
  });
});

describe("contact API and admin messages", () => {
  it("stores the message, shows it to the admin and lets the admin mark it as answered", async () => {
    const res = await postContact(req(valid));
    expect(res.status).toBe(201);
    const { reference } = await res.json();

    const cookie = { cookie: `kme_admin=${createSessionToken()}` };
    const data = await (await adminData(new Request("http://localhost/api/admin/data", { headers: cookie }))).json();
    expect(data.messages).toHaveLength(1);
    expect(data.messages[0]).toMatchObject({ reference, status: "new", subject: "question" });

    const patched = await adminPatch(req({ type: "message", reference, status: "answered" }, cookie));
    expect((await patched.json()).message.status).toBe("answered");
    expect((await adminPatch(req({ type: "message", reference, status: "deleted" }, cookie))).status).toBe(422);
  });

  it("rejects invalid messages with 422", async () => {
    expect((await postContact(req({ ...valid, consent: false }))).status).toBe(422);
  });

  it("rate-limits the contact form", async () => {
    const ip = { "x-forwarded-for": "7.7.7.7" };
    for (let i = 0; i < 5; i++) await postContact(req(valid, ip));
    expect((await postContact(req(valid, ip))).status).toBe(429);
  });
});

describe("social links", () => {
  it("shows the official accounts by default, without tracking parameters, and hides Facebook until set", () => {
    // Values are read at import time from NEXT_PUBLIC_* env vars; none are set in tests.
    const links = configuredSocialLinks();
    expect(links.map((s) => s.id)).toEqual(["instagram", "tiktok", "snapchat"]);
    expect(links.every((s) => s.url.startsWith("https://") && !s.url.includes("?"))).toBe(true);
  });
});
