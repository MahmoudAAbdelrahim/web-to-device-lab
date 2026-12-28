import { createHmac, timingSafeEqual } from "crypto";

// توكن حذف لكل جلسة: بيتم إصداره للزائر وقت الإنشاء، ومش بيتخزن في القاعدة.
// HMAC بمفتاح سيرفر — أي حد معاه الـsession id لوحده مش يقدر يمسح الجلسة.
function secret(): string {
  return (
    process.env.SESSION_DELETE_SECRET ||
    process.env.DASHBOARD_PASSWORD_HASH ||
    process.env.DASHBOARD_PASSWORD ||
    "web-to-device-lab-local"
  );
}

export function deleteTokenFor(sessionId: string): string {
  return createHmac("sha256", secret()).update(`delete:${sessionId}`).digest("hex");
}

export function verifyDeleteToken(sessionId: string, token: string): boolean {
  if (!token) return false;
  const expected = deleteTokenFor(sessionId);
  try {
    return timingSafeEqual(Buffer.from(token), Buffer.from(expected));
  } catch {
    return false;
  }
}
