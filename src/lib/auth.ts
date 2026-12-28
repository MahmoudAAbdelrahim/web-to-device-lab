import { createHash, timingSafeEqual } from "crypto";
import { cookies } from "next/headers";

export const AUTH_COOKIE = "wtd_dash";
export const SESSION_HOURS = 8;

export function dashboardPassword(): string {
  return process.env.DASHBOARD_PASSWORD ?? "";
}

// الباسورد المخزّن كـhash (sha256 hex). لو متظبط، هو اللي بيتقارن بيه
// وDASHBOARD_PASSWORD (النص الصريح) بيتجاهل.
export function dashboardPasswordHash(): string {
  return (process.env.DASHBOARD_PASSWORD_HASH ?? "").trim().toLowerCase();
}

export function passwordMatches(input: string): boolean {
  const hash = dashboardPasswordHash();
  if (hash) {
    const got = createHash("sha256").update(input).digest("hex");
    try {
      return timingSafeEqual(Buffer.from(got), Buffer.from(hash));
    } catch {
      return false;
    }
  }
  const pw = dashboardPassword();
  if (!pw) return false;
  try {
    return timingSafeEqual(Buffer.from(input), Buffer.from(pw));
  } catch {
    return false;
  }
}

export function tokenFor(password: string): string {
  return createHash("sha256").update(`${password}::web-to-device-lab`).digest("hex");
}

export async function isAuthed(): Promise<boolean> {
  const pw = dashboardPasswordHash() || dashboardPassword();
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
