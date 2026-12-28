import { NextRequest, NextResponse } from "next/server";

export const dynamic = "force-dynamic";

// هدف تدريبي محلي لإظهار الفرق بين إجراء محمي بـtoken وإجراء بيعتمد على الكوكي بس.
// مفيش أي تغيير حقيقي على أي بيانات — بيرجّع نتيجة فقط.
export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => ({}));
  const token = String((body as any)?.csrfToken ?? req.headers.get("x-csrf-token") ?? "");
  const mode = String((body as any)?.mode ?? "no_token");
  const action = String((body as any)?.action ?? "delete_account").slice(0, 40);

  if (mode === "cookie_no_token") {
    const cookie = req.headers.get("cookie") ?? "";
    const hasSession = cookie.includes("lab_session=");
    if (!hasSession) {
      return NextResponse.json(
        { ok: false, action, rejected: "no_session_cookie", note: "مفيش كوكي جلسة — مفيش CSRF" },
        { status: 401 },
      );
    }
    return NextResponse.json({
      ok: true,
      action,
      note: "الطلب اتنفّذ بالكوكي من غير أي token — ده CSRF كلاسيكي",
    });
  }

  if (mode === "with_token") {
    const expected = "lab-token-123";
    if (token !== expected) {
      return NextResponse.json(
        { ok: false, action, rejected: "csrf_token_missing_or_wrong", note: "الطلب اترفض لأن الـtoken مش مطابق" },
        { status: 403 },
      );
    }
    return NextResponse.json({ ok: true, action, note: "الطلب اتنفّذ لأن الـtoken مطابق" });
  }

  return NextResponse.json({
    ok: true,
    action,
    note: "الطلب اتنفّذ من غير token — المتصفح مبعتش أي حاجة تفرّق بينك وبين موقع تاني",
  });
}

export async function GET() {
  const html = `<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8">
<title>CSRF — صفحة المهاجم (تدريب)</title>
<style>body{font-family:system-ui;background:#0b1120;color:#e2e8f0;padding:18px;font-size:13px;line-height:1.8}
pre{background:#111827;padding:10px;border-radius:8px;direction:ltr;text-align:left;font-size:11px;overflow:auto}</style></head>
<body><h1 style="font-size:15px">صفحة المهاجم (تدريب)</h1>
<p>دي صفحة بتحاول تنفّذ إجراء على هدف المختبر من غير علم المستخدم. الهدف: <code>/api/attacks/csrf-target</code></p>
<pre>fetch('/api/attacks/csrf-target', {method:'POST', headers:{'content-type':'application/json'}, body: JSON.stringify({action:'delete_account', mode:'no_token'})})</pre>
<p>نفس الطلب مع <code>mode:'with_token'</code> وtoken غلط بيرجع 403 — ده الفرق اللي الـtoken بيعمله.</p>
</body></html>`;
  return new Response(html, {
    headers: {
      "content-type": "text/html; charset=utf-8",
      // كوكي جلسة تدريبي — بيوضّح إن الطلب بيتنفّذ بالكوكي من غير token
      "set-cookie": "lab_session=demo-session-123; Path=/; SameSite=Lax",
    },
  });
}
