import { NextRequest, NextResponse } from "next/server";
import { AUTH_COOKIE, SESSION_HOURS, dashboardPassword, tokenFor } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => ({}));
  const password = typeof body?.password === "string" ? body.password : "";
  const expected = dashboardPassword();

  if (!expected) {
    return NextResponse.json({ ok: true, note: "no_password_configured" });
  }
  if (password !== expected) {
    return NextResponse.json({ ok: false, error: "wrong_password" }, { status: 401 });
  }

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
