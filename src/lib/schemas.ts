// تحقق من الـpayload بدون أي اعتماديات خارجية (نسخة مصغّرة بنفس فكرة Zod:
// safeParse + رسائل أخطاء بالحقل). أي payload مش مطابق بيرجع 400 قبل المنطق أو قاعدة البيانات.
export type Issue = { path: string; message: string };
export type Result<T> = { success: true; data: T } | { success: false; error: { issues: Issue[] } };

export type Shape = Record<string, (v: unknown) => string | null>;

export function run<T>(shape: Shape, input: unknown): Result<T> {
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    return { success: false, error: { issues: [{ path: "body", message: "must be an object" }] } };
  }
  const src = input as Record<string, unknown>;
  const issues: Issue[] = [];
  const out: Record<string, unknown> = {};
  for (const [key, check] of Object.entries(shape)) {
    const msg = check(src[key]);
    if (msg) issues.push({ path: key, message: msg });
    else if (src[key] !== undefined) out[key] = src[key];
  }
  if (issues.length) return { success: false, error: { issues } };
  return { success: true, data: out as T };
}

export const str = (min: number, max: number) => (v: unknown) =>
  v === undefined ? null : typeof v !== "string" ? "must be a string" : v.length < min ? `min ${min} chars` : v.length > max ? `max ${max} chars` : null;

const optStr = (max: number) => (v: unknown) => (v === undefined ? null : typeof v !== "string" ? "must be a string" : v.length > max ? `max ${max} chars` : null);

const optBool = (v: unknown) => (v === undefined ? null : typeof v === "boolean" ? null : "must be a boolean");

const optNum = (max: number) => (v: unknown) =>
  v === undefined ? null : typeof v !== "number" || !Number.isFinite(v) || v < 0 || v > max ? `must be a number 0..${max}` : null;

const obj = (v: unknown) => (v === undefined ? null : !v || typeof v !== "object" || Array.isArray(v) ? "must be an object" : null);

const sessionId = str(6, 64);

export type IngestBody = { sessionId: string; data: Record<string, unknown> };
export const ingestSchema = { safeParse: (v: unknown) => run<IngestBody>({ sessionId, data: obj }, v) };

export type DownloadTestBody = {
  sessionId: string;
  started?: boolean;
  filename?: string;
  mime?: string;
  bytes?: number;
  source?: string;
  at?: string;
  saved?: string;
  opened?: string;
};
export const downloadTestSchema = {
  safeParse: (v: unknown) =>
    run<DownloadTestBody>(
      {
        sessionId,
        started: optBool,
        filename: optStr(200),
        mime: optStr(120),
        bytes: optNum(50 * 1024 * 1024),
        source: optStr(200),
        at: optStr(40),
        saved: optStr(32),
        opened: optStr(32),
      },
      v,
    ),
};

export type NetworkTestBody = { sessionId: string; results?: Record<string, unknown> };
export const networkTestSchema = { safeParse: (v: unknown) => run<NetworkTestBody>({ sessionId, results: obj }, v) };

export type PermissionBody = {
  sessionId: string;
  name: string;
  state: string;
  decision?: string;
  result?: string;
  error?: string;
  browser?: string;
  at?: string;
  durationSec?: number;
  stored?: boolean;
};
export const permissionSchema = {
  safeParse: (v: unknown) =>
    run<PermissionBody>(
      {
        sessionId,
        name: str(2, 64),
        state: str(2, 32),
        decision: optStr(32),
        result: optStr(200),
        error: optStr(500),
        browser: optStr(1024),
        at: optStr(40),
        durationSec: optNum(600),
        stored: optBool,
      },
      v,
    ),
};

export function badRequest(err: { issues: Issue[] }) {
  const i = err.issues[0];
  return { error: "bad_request", field: i ? i.path : "body", message: i ? i.message : "invalid" };
}
