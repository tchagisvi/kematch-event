import {
  checkPassword,
  clearSessionCookie,
  clientKey,
  createSessionToken,
  isAdminConfigured,
  isAdminRequest,
  isHttps,
  rateLimit,
  sessionCookie,
} from "@/lib/auth";
import { readJson } from "@/lib/http";
import { getStore } from "@/lib/store";

/** GET — is the current browser logged in as admin? */
export async function GET(request: Request) {
  return Response.json({
    authenticated: isAdminRequest(request),
    configured: isAdminConfigured(),
    storage: getStore().kind,
  });
}

/** POST { password } — log in (5 attempts per 15 minutes). */
export async function POST(request: Request) {
  if (!isAdminConfigured()) return Response.json({ error: "not_configured" }, { status: 503 });
  if (!rateLimit(`login:${clientKey(request)}`, 5, 15 * 60_000)) {
    return Response.json({ error: "rate_limited" }, { status: 429 });
  }
  const read = await readJson(request);
  if ("error" in read) return read.error;
  const { password } = (read.body ?? {}) as Record<string, unknown>;
  if (!checkPassword(password)) return Response.json({ error: "invalid" }, { status: 401 });
  return Response.json(
    { authenticated: true },
    { headers: { "Set-Cookie": sessionCookie(createSessionToken(), isHttps(request)) } },
  );
}

/** DELETE — log out. */
export async function DELETE() {
  return Response.json({ authenticated: false }, { headers: { "Set-Cookie": clearSessionCookie() } });
}
