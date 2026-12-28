import { createHash, timingSafeEqual } from "crypto";
import { cookies } from "next/headers";

export const AUTH_COOKIE = "wtd_dash";
export const SESSION_HOURS = 8;

export function dashboardPassword(): string {
  return process.env.DASHBOARD_PASSWORD ?? "";
}

export function tokenFor(password: string): string {
  return createHash("sha256").update(`${password}::web-to-device-lab`).digest("hex");
}

export async function isAuthed(): Promise<boolean> {
  const pw = dashboardPassword();
  if (!pw) return true;
  const store = await cookies();
  const value = store.get(AUTH_COOKIE)?.value;
  if (!value) return false;
  const expected = tokenFor(pw);
  try {
    return timingSafeEqual(Buffer.from(value), Buffer.from(expected));
  } catch {
    return false;
  }
}
