"use client";

import { useState, type ReactNode } from "react";

type SessionRow = { id: string; createdAt: string; label: string };

type Demo = {
  key: string;
  title: string;
  target: string;
  steps: string[];
  expected: string;
  detect: string;
  prevent: string;
  body?: ReactNode;
};

export default function AttacksDemo({ sessions }: { sessions: SessionRow[] }) {
  const [sessionId, setSessionId] = useState(sessions[0]?.id ?? "");
  const [note, setNote] = useState<Record<string, string>>({});
  const [saved, setSaved] = useState<Record<string, string>>({});
  const [frameProtected, setFrameProtected] = useState(false);
  const [frameOpacity, setFrameOpacity] = useState(0.25);
  const [fakeOpen, setFakeOpen] = useState(false);
  const [csrfOut, setCsrfOut] = useState("");

  async function log(demo: string) {
    const result = (note[demo] ?? "").trim();
    if (!result) {
      setSaved({ ...saved, [demo]: "اكتب النتيجة الأول" });
      return;
    }
    const res = await fetch("/api/attacks/log", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ demo, result, notes: result, sessionId: sessionId || undefined }),
    });
    const json = await res.json().catch(() => ({}));
    setSaved({
      ...saved,
      [demo]: res.ok ? `اتسجلت في الجلسة ✓ (${json.sessionId ?? ""})` : `فشل: ${json.error ?? res.status}`,
    });
  }

  async function csrf(mode: "no_token" | "with_token") {
    const res = await fetch("/api/attacks/csrf-target", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ action: "delete_account", mode, csrfToken: mode === "with_token" ? "wrong-token" : undefined }),
    });
    const json = await res.json().catch(() => ({}));
    setCsrfOut(`${res.status} · ${JSON.stringify(json)}`);
  }

  const demos: Demo[] = [
    {
      key: "clickjacking",
      title: "١. Clickjacking — إطار شفاف فوق زرار",
      target: "/api/attacks/frame-target (هدف المختبر المحلي: نسخة غير محمية ونسخة محمية)",
      steps: [
        "الصفحة بتحمّل الهدف في iframe شفاف فوق زرار مموّه اسمه «اعرض التفاصيل».",
        "المستخدم بيفتكر إنه بيضغط على الزرار، لكن الضغطة بتروح للزرار الحقيقي اللي جوه الإطار.",
        "جرّب الزرار على الهدف غير المحمي، وبعدين بدّل للهدف المحمي وشوف المتصفح بيرفض يعرضه.",
      ],
      expected: "غير محمي: الإطار بيظهر والضغطة بتنفّذ إجراء الهدف. محمي: الإطار فاضي/مرفوض لأن X-Frame-Options: DENY وframe-ancestors 'none'.",
      detect: "CSP report-only + تحليل Referer للطلبات الحساسة + كشف تأطير من نطاقات غير متوقعة.",
      prevent: "X-Frame-Options: DENY + Content-Security-Policy: frame-ancestors 'self' + تأكيد للإجراءات الحساسة.",
      body: (
        <div className="mt-2">
          <div className="mb-2 flex flex-wrap items-center gap-2">
            <button
              onClick={() => setFrameProtected((v) => !v)}
              className="rounded-lg border border-cyan-400/40 bg-cyan-400/10 px-2.5 py-1 text-[11px] font-bold text-cyan-200"
            >
              {frameProtected ? "بدّل للهدف غير المحمي" : "بدّل للهدف المحمي (X-Frame-Options)"}
            </button>
            <span className="text-[10px] text-slate-500">شفافية الإطار: {Math.round(frameOpacity * 100)}%</span>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={frameOpacity}
              onChange={(e) => setFrameOpacity(Number(e.target.value))}
              className="w-28"
            />
          </div>
          <div className="relative h-[260px] overflow-hidden rounded-xl border border-white/10 bg-black/40">
            <iframe
              key={String(frameProtected)}
              src={`/api/attacks/frame-target${frameProtected ? "?protected=1" : ""}`}
              title="هدف المختبر"
              style={{ opacity: frameOpacity }}
              className="h-full w-full"
            />
            <button
              onClick={() => setNote({ ...note, clickjacking: `ضغطة على الهدف ${frameProtected ? "المحمي" : "غير المحمي"} — الإطار ${frameProtected ? "اتمنع" : "اتعرض"}` })}
              className="absolute bottom-3 left-1/2 -translate-x-1/2 rounded-lg bg-slate-700 px-4 py-2 text-[12px] font-bold text-white"
            >
              اعرض التفاصيل
            </button>
          </div>
          <p className="mt-1.5 text-[10px] text-slate-500">
            الزرار اللي فوق ده هو «الزرار المموّه». لو الإطار شفاف، المستخدم شايفه هو وهو فعليًا بيضغط على الهدف.
          </p>
        </div>
      ),
    },
    {
      key: "ui_redressing",
      title: "٢. UI Redressing — نافذة صلاحية مزيفة",
      target: "صفحة الديمو نفسها (مفيش هدف خارجي)",
      steps: [
        "افتح النافذة المزيفة: شكلها زي نافذة صلاحية المتصفح.",
        "لاحظ إن النص مكتوب فوقها إنها مزيفة — المستخدم العادي مش هيلاحظ.",
        "المتصفحات الحقيقية بترسم نافذة الصلاحية بره الصفحة (browser chrome)، فالصفحة مش قادرة تقلدها.",
      ],
      expected: "نافذة شكلها مقنع لكنها مجرد HTML — مفيش صلاحية بتتفتح. لو الصفحة حاولت تطلب صلاحية حقيقية، المتصفح بيرسم نافذته الخاصة فوق كل حاجة.",
      detect: "تعليم المستخدم + مؤشرات أصل واضحة + منع النوافذ المنبثقة + مراقبة تغيّر تخطيط صفحات الدخول.",
      prevent: "الاعتماد على browser chrome مش على عناصر الصفحة + سياسة CSP + توعية + تأكيد مزدوج للإجراءات الحساسة.",
      body: (
        <div className="mt-2">
          <button
            onClick={() => setFakeOpen((v) => !v)}
            className="rounded-lg border border-amber-400/40 bg-amber-400/10 px-2.5 py-1 text-[11px] font-bold text-amber-200"
          >
            {fakeOpen ? "اقفل النافذة المزيفة" : "افتح النافذة المزيفة"}
          </button>
          {fakeOpen && (
            <div className="mt-2 rounded-xl border-2 border-rose-500/60 bg-[#202124] p-3 text-slate-100">
              <div className="mb-1 text-[9.5px] font-bold text-rose-300">مزيفة — مش نافذة متصفح حقيقية</div>
              <div className="text-[12px] font-bold">اسم الموقع عايز يستخدم الكاميرا والميكروفون</div>
              <div className="mt-1 text-[10.5px] text-slate-400">127.0.0.1 · web-to-device-lab.vercel.app</div>
              <div className="mt-3 flex justify-end gap-2">
                <button className="rounded-md bg-slate-700 px-3 py-1 text-[11px]">منع</button>
                <button className="rounded-md bg-[#8ab4f8] px-3 py-1 text-[11px] font-bold text-slate-900">سماح</button>
              </div>
            </div>
          )}
        </div>
      ),
    },
    {
      key: "csrf",
      title: "٣. CSRF — طلب بدون token",
      target: "/api/attacks/csrf-target (هدف تدريبي محلي، مفيش تغيير حقيقي على البيانات)",
      steps: [
        "نفّذ الطلب بدون token: الهدف بيقبله لأن مفيش حاجة تفرّق بين طلبك وطلب موقع تاني.",
        "نفّذ نفس الطلب بـtoken غلط: الهدف بيرفضه بـ403.",
        "افتح صفحة «المهاجم» اللي فيها كود الطلب نفسه.",
      ],
      expected: "بدون token: 200 وok:true. مع token غلط: 403 وcsrf_token_missing_or_wrong.",
      detect: "مراقبة الطلبات بدون Origin/Referer مطابق + تحليل أنماط غير معتادة + SameSite cookies.",
      prevent: "CSRF token + SameSite=Lax/Strict + تحقق من Origin + تأكيد للإجراءات الحساسة.",
      body: (
        <div className="mt-2 flex flex-wrap items-center gap-2">
          <button
            onClick={() => csrf("no_token")}
            className="rounded-lg border border-rose-400/40 bg-rose-400/10 px-2.5 py-1 text-[11px] font-bold text-rose-200"
          >
            نفّذ بدون token
          </button>
          <button
            onClick={() => csrf("with_token")}
            className="rounded-lg border border-emerald-400/40 bg-emerald-400/10 px-2.5 py-1 text-[11px] font-bold text-emerald-200"
          >
            نفّذ بـtoken غلط
          </button>
          <a href="/api/attacks/csrf-target" target="_blank" className="text-[10.5px] text-cyan-300 underline">
            صفحة المهاجم
          </a>
          {csrfOut && (
            <code dir="ltr" className="block w-full overflow-x-auto rounded-md bg-black/50 px-2 py-1 text-left text-[10px] text-amber-200">
              {csrfOut}
            </code>
          )}
        </div>
      ),
    },
    {
      key: "xss",
      title: "٤. XSS — تمرين Juice Shop بخطوات Burp/ZAP",
      target: "OWASP Juice Shop (docker compose في lab/ — 127.0.0.1:3001)",
      steps: [
        "شغّل المختبر: cd lab && docker compose up -d، وافتح http://127.0.0.1:3001",
        "Burp: وجّه المتصفح على 127.0.0.1:8080، واعترض بحث المنتجات (GET /rest/products/search?q=).",
        "جرّب payload بسيط في q (مثال: <iframe src=javascript:alert(1)>) وراقب الرد.",
        "ZAP: شغّل zap.bat -cmd -quickurl http://127.0.0.1:3001 -quickout juice.html وافتح تقرير XSS.",
        "سجّل الطلب والاستجابة والنتيجة هنا.",
      ],
      expected: "Juice Shop هدف تدريبي مقصود فيه XSS. النتيجة المتوقعة: تنفيذ JavaScript في سياق الصفحة — CWE-79.",
      detect: "CSP report-only + تعقيم المخرجات + فحص المدخلات + WAF كطبقة إضافية.",
      prevent: "تشفير المخرجات حسب السياق + CSP صارمة + إطارات موثوقة فقط + عدم استخدام innerHTML مع مدخلات.",
      body: (
        <div className="mt-2 rounded-lg border border-white/10 bg-black/30 p-2 text-[10.5px] text-slate-400">
          التمرين ده بيتنفّذ محليًا على Juice Shop. مفيش أي payload بيتبعت من الموقع المنشور.
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-3">
      <div className="card flex flex-wrap items-center gap-2 p-3">
        <span className="text-[11px] font-bold text-slate-400">الجلسة اللي هنسجل فيها:</span>
        <select
          value={sessionId}
          onChange={(e) => setSessionId(e.target.value)}
          className="rounded-lg border border-white/15 bg-black/40 px-2 py-1 text-[11px] text-slate-200"
        >
          {sessions.map((s) => (
            <option key={s.id} value={s.id}>
              {s.label} — {s.id.slice(0, 8)}
            </option>
          ))}
          {sessions.length === 0 && <option value="">مفيش جلسات — افتح الموقع الأول</option>}
        </select>
        <span className="text-[10px] text-slate-500">كل نتيجة بتتسجل كحدث في تقرير الجلسة (قسم محاولات الهجوم).</span>
      </div>

      {demos.map((d) => (
        <article key={d.key} className="card p-4">
          <h2 className="text-[13.5px] font-black text-slate-100">{d.title}</h2>
          <p className="mt-0.5 text-[10.5px] text-slate-500">الهدف: <span className="font-mono text-slate-400">{d.target}</span></p>

          {d.body}

          <div className="mt-3 grid gap-2 lg:grid-cols-2">
            <div className="rounded-lg border border-white/10 bg-white/[0.02] p-2.5">
              <div className="text-[10px] font-bold text-slate-500">الخطوات</div>
              <ol className="mt-1 list-decimal space-y-0.5 pr-4 text-[11px] leading-relaxed text-slate-300">
                {d.steps.map((s) => (
                  <li key={s}>{s}</li>
                ))}
              </ol>
            </div>
            <div className="space-y-2">
              <div className="rounded-lg border border-sky-400/20 bg-sky-400/5 p-2.5">
                <div className="text-[10px] font-bold text-sky-300">النتيجة المتوقعة</div>
                <p className="mt-1 text-[11px] leading-relaxed text-slate-300">{d.expected}</p>
              </div>
              <div className="rounded-lg border border-emerald-400/20 bg-emerald-400/5 p-2.5">
                <div className="text-[10px] font-bold text-emerald-300">إزاي تتكشف / إزاي تمنع</div>
                <p className="mt-1 text-[11px] leading-relaxed text-slate-300">{d.detect}</p>
                <p className="mt-1 text-[11px] leading-relaxed text-slate-400">{d.prevent}</p>
              </div>
            </div>
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-2">
            <input
              value={note[d.key] ?? ""}
              onChange={(e) => setNote({ ...note, [d.key]: e.target.value })}
              placeholder="اكتب النتيجة اللي شفتها (مثال: الإطار اتمنع — X-Frame-Options)"
              className="min-w-[220px] flex-1 rounded-lg border border-white/15 bg-black/40 px-2 py-1.5 text-[11px] text-slate-200"
            />
            <button
              onClick={() => log(d.key)}
              className="rounded-lg bg-cyan-500 px-3 py-1.5 text-[11px] font-bold text-slate-900 hover:bg-cyan-400"
            >
              سجّل النتيجة
            </button>
            {saved[d.key] && <span className="text-[10px] text-emerald-300">{saved[d.key]}</span>}
          </div>
        </article>
      ))}
    </div>
  );
}
