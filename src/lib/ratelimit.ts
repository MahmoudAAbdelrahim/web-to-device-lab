// حد أقصى لمحاولات الدخول الفاشلة: في الذاكرة لكل instance.
// مش بديل عن WAF — بس بيمنع التخمين السريع على نفس الـIP.
type Bucket = { count: number; resetAt: number };

const buckets = new Map<string, Bucket>();
const WINDOW_MS = 10 * 60 * 1000;
const MAX_FAILURES = 10;

export function clientKey(req: Request): string {
  const h = req.headers;
  const fwd = h.get("x-forwarded-for");
  if (fwd) return fwd.split(",")[0].trim();
  return h.get("x-real-ip") ?? "unknown";
}

export function checkLimit(key: string): { allowed: boolean; retryAfterSec: number; remaining: number } {
  const now = Date.now();
  const b = buckets.get(key);
  if (!b || b.resetAt <= now) {
    return { allowed: true, retryAfterSec: 0, remaining: MAX_FAILURES };
  }
  const allowed = b.count < MAX_FAILURES;
  return {
    allowed,
    retryAfterSec: allowed ? 0 : Math.ceil((b.resetAt - now) / 1000),
    remaining: Math.max(0, MAX_FAILURES - b.count),
  };
}

export function recordFailure(key: string): void {
  const now = Date.now();
  const b = buckets.get(key);
  if (!b || b.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + WINDOW_MS });
    return;
  }
  b.count += 1;
  if (buckets.size > 5000) {
    for (const [k, v] of buckets) if (v.resetAt <= now) buckets.delete(k);
  }
}

export function clearKey(key: string): void {
  buckets.delete(key);
}
