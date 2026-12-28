import { NextRequest } from "next/server";

export const dynamic = "force-dynamic";

// هدف تدريبي محلي: صفحة فيها زرار حساس.
// ?protected=1 بيرجّع نفس الصفحة بترويسات منع التأطير (زي ما أي موقع محمي بيعمل).
export async function GET(req: NextRequest) {
  const url = new URL(req.url);
  const protectedTarget = url.searchParams.get("protected") === "1";

  const html = `<!doctype html>
<html lang="ar" dir="rtl"><head><meta charset="utf-8">
<title>هدف المختبر — ${protectedTarget ? "محمي" : "غير محمي"}</title>
<style>
 body{font-family:system-ui,sans-serif;background:#0b1120;color:#e2e8f0;margin:0;padding:18px}
 .card{max-width:520px;margin:0 auto;background:#111827;border:1px solid #1f2937;border-radius:14px;padding:18px}
 h1{font-size:15px;margin:0 0 6px}
 p{font-size:12px;color:#94a3b8;line-height:1.7;margin:0 0 12px}
 button{background:#dc2626;color:#fff;border:0;border-radius:10px;padding:10px 16px;font-size:13px;font-weight:700}
 .badge{display:inline-block;font-size:10px;padding:2px 8px;border-radius:999px;margin-bottom:10px;
   background:${protectedTarget ? "#064e3b" : "#7f1d1d"};color:${protectedTarget ? "#6ee7b7" : "#fecaca"}}
</style></head><body>
<div class="card">
 <span class="badge">${protectedTarget ? "هدف محمي: X-Frame-Options: DENY + frame-ancestors 'none'" : "هدف غير محمي: مفيش أي ترويسة منع تأطير"}</span>
 <h1>هدف المختبر — صفحة فيها إجراء حساس</h1>
 <p>الصفحة دي بتقلد صفحة فيها زرار «احذف الحساب». الغرض إنك تشوف الفرق بين هدف بيسمح بالتأطير وهدف بيمنعه.</p>
 <button id="danger">احذف الحساب</button>
 <p id="out" style="margin-top:12px;color:#f87171"></p>
</div>
<script>
 document.getElementById('danger').addEventListener('click', function () {
   document.getElementById('out').textContent = 'تم تنفيذ الإجراء (هدف تدريبي — مفيش حذف حقيقي)';
 });
</script>
</body></html>`;

  const headers: Record<string, string> = { "content-type": "text/html; charset=utf-8" };
  if (protectedTarget) {
    headers["x-frame-options"] = "DENY";
    headers["content-security-policy"] = "frame-ancestors 'none'";
  }
  return new Response(html, { headers });
}
