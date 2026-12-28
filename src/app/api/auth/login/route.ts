import { NextRequest, NextResponse } from "next/server";
import { AUTH_COOKIE, SESSION_HOURS, dashboardPassword, dashboardPasswordHash, passwordMatches, tokenFor } from "@/lib/auth";
import { checkLimit, clearKey, clientKey, recordFailure } from "@/lib/ratelimit";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  const key = clientKey(req);
  const limit = checkLimit(key);
  if (!limit.allowed) {
    return NextResponse.json(
      { ok: false, error: "too_many_attempts", retryAfter: limit.retryAfterSec },
      { status: 429, headers: { "retry-after": String(limit.retryAfterSec) } },
    );
  }

  const body = await req.json().catch(() => ({}));
  const password = typeof body?.password === "string" ? body.password : "";
  const expected = dashboardPasswordHash() || dashboardPassword();

  if (!expected) {
    return NextResponse.json({ ok: true, note: "no_password_configured" });
  }
  if (!passwordMatches(password)) {
    recordFailure(key);
    return NextResponse.json(
      { ok: false, error: "wrong_password", remaining: Math.max(0, limit.remaining - 1) },
      { status: 401 },
    );
  }

  clearKey(key);

  const res = NextResponse.json({ ok: true });
  res.cookies.set(AUTH_COOKIE, tokenFor(expected), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_HOURS * 60 * 60,
  });
  return res;
}
