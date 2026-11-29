import { createHash, createHmac, timingSafeEqual } from "node:crypto";

export const SESSION_COOKIE = "kme_admin";
export const SESSION_TTL_SECONDS = 8 * 60 * 60;

function sha256(value: string): Buffer {
  return createHash("sha256").update(value).digest();
}

function secret(): string | undefined {
  const password = process.env.ADMIN_PASSWORD;
  if (!password) return undefined;
  return process.env.SESSION_SECRET || `kematch-session:${sha256(password).toString("hex")}`;
}

export function isAdminConfigured(): boolean {
  return Boolean(process.env.ADMIN_PASSWORD && process.env.ADMIN_PASSWORD.length >= 8);
}

/** Constant-time password comparison. */
export function checkPassword(candidate: unknown): boolean {
  const password = process.env.ADMIN_PASSWORD;
  if (!isAdminConfigured() || typeof candidate !== "string" || !password) return false;
  return timingSafeEqual(sha256(candidate), sha256(password));
}

function sign(payload: string, key: string): string {
  return createHmac("sha256", key).update(payload).digest("base64url");
}

export function createSessionToken(nowMs: number = Date.now()): string {
  const key = secret();
  if (!key) throw new Error("ADMIN_PASSWORD is not configured");
  const exp = String(Math.floor(nowMs / 1000) + SESSION_TTL_SECONDS);
  return `${exp}.${sign(exp, key)}`;
}

export function verifySessionToken(token: string | undefined, nowMs: number = Date.now()): boolean {
  const key = secret();
  if (!key || !token) return false;
  const [exp, signature] = token.split(".");
  if (!exp || !signature || !/^\d+$/.test(exp)) return false;
  if (Number(exp) * 1000 < nowMs) return false;
  const expected = Buffer.from(sign(exp, key));
  const given = Buffer.from(signature);
  return expected.length === given.length && timingSafeEqual(expected, given);
}

export function readCookie(request: Request, name: string): string | undefined {
  const header = request.headers.get("cookie") ?? "";
  for (const part of header.split(";")) {
    const [k, ...v] = part.trim().split("=");
    if (k === name) return decodeURIComponent(v.join("="));
  }
  return undefined;
}

export function isAdminRequest(request: Request): boolean {
  return verifySessionToken(readCookie(request, SESSION_COOKIE));
}

/** True when the visitor reached us over HTTPS (directly or through Vercel's proxy). */
export function isHttps(request: Request): boolean {
  const forwarded = request.headers.get("x-forwarded-proto")?.split(",")[0].trim();
  return forwarded ? forwarded === "https" : new URL(request.url).protocol === "https:";
}

/**
 * The cookie is "Secure" on HTTPS (Vercel). Over plain http://localhost (Docker, dev) a Secure
 * cookie would never be sent back by the browser, so the admin could not stay logged in.
 */
export function sessionCookie(token: string, secure: boolean): string {
  return `${SESSION_COOKIE}=${token}; HttpOnly; SameSite=Strict; Path=/; Max-Age=${SESSION_TTL_SECONDS}${secure ? "; Secure" : ""}`;
}

export function clearSessionCookie(): string {
  return `${SESSION_COOKIE}=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0`;
}

/** Very small in-memory rate limiter (per server instance). */
const attempts = new Map<string, { count: number; resetAt: number }>();

export function rateLimit(key: string, limit: number, windowMs: number, nowMs: number = Date.now()): boolean {
  const entry = attempts.get(key);
  if (!entry || entry.resetAt < nowMs) {
    attempts.set(key, { count: 1, resetAt: nowMs + windowMs });
    return true;
  }
  entry.count += 1;
  return entry.count <= limit;
}

export function clientKey(request: Request): string {
  return request.headers.get("x-forwarded-for")?.split(",")[0].trim() || "local";
}

export function unauthorized(): Response {
  return Response.json({ error: "unauthorized" }, { status: 401 });
}
