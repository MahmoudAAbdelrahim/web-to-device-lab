"use client";

import { useState } from "react";

type Rec = {
  started: boolean;
  filename: string;
  mime: string;
  bytes: number;
  source: string;
  at: string;
  saved: string;
  opened: string;
  requiredInteraction: boolean;
};

export default function DownloadTest({ sessionId }: { sessionId: string | null }) {
  const [rec, setRec] = useState<Rec | null>(null);
  const [busy, setBusy] = useState(false);

  const send = async (r: Rec) => {
    setRec(r);
    if (!sessionId) return;
    await fetch("/api/download-test", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ sessionId, ...r }),
    }).catch(() => {});
  };

  const start = async () => {
    setBusy(true);
    const url = `/api/demo-file${sessionId ? `?session=${sessionId}` : ""}`;
    let mime = "text/plain";
    let bytes = 0;
    try {
      const head = await fetch(url, { method: "GET" });
      mime = head.headers.get("content-type") ?? "text/plain";
      bytes = Number(head.headers.get("content-length") ?? 0);
      await head.arrayBuffer();
    } catch {}

    const a = document.createElement("a");
    a.href = url;
    a.download = "web-to-device-lab-demo.txt";
    a.rel = "noopener";
    document.body.appendChild(a);
    a.click();
    a.remove();

    await send({
      started: true,
      filename: "web-to-device-lab-demo.txt",
      mime,
      bytes,
      source: url,
      at: new Date().toISOString(),
      saved: "unknown",
      opened: "no",
      requiredInteraction: true,
    });
    setBusy(false);
  };

  const mark = (patch: Partial<Rec>) => {
    if (!rec) return;
    send({ ...rec, ...patch });
  };

  return (
    <div>
      <p className="mb-3 text-[10.5px] leading-relaxed text-slate-500">
        الاختبار بيبدأ بضغطة منك (مفيش تنزيل تلقائي). اللي بيتقاس بعد كده: هل المتصفح نزّل الملف من غير أي
        تفاعل إضافي، وهل ظهر في شريط التنزيلات.
      </p>

      <button
        onClick={start}
        disabled={busy}
        className="w-full rounded-xl bg-gradient-to-l from-cyan-400 to-indigo-500 py-2.5 text-xs font-bold text-slate-950 disabled:opacity-50"
      >
        {busy ? "بيجرّب…" : "ابدأ اختبار التنزيل"}
      </button>

      {rec && (
        <div className="mt-3 space-y-1.5 rounded-xl border border-white/8 bg-white/[0.02] p-3 text-[10.5px]">
          {[
            ["هل بدأ التنزيل", rec.started ? "أيوه" : "لأ"],
            ["اسم الملف", rec.filename],
            ["نوع MIME", rec.mime],
            ["الحجم", `${rec.bytes} بايت`],
            ["المصدر", rec.source],
            ["الوقت", new Date(rec.at).toLocaleTimeString("ar-EG", { hour12: false })],
            ["المتصفح طلب تفاعل", rec.requiredInteraction ? "أيوه (الزرار نفسه)" : "لأ"],
            ["اتحفظ الملف", rec.saved === "yes" ? "لقيته في التنزيلات" : rec.saved === "no" ? "مش لقيته" : "المتصفح مش بيفصح"],
            ["حاولت تفتحه", rec.opened === "yes" ? "أيوه" : "لأ"],
          ].map(([k, v]) => (
            <div key={String(k)} className="flex justify-between gap-2">
              <span className="text-slate-500">{k}</span>
              <span className="mono max-w-[62%] break-words text-left text-slate-200">{String(v)}</span>
            </div>
          ))}

          <div className="flex gap-2 pt-2">
            <button onClick={() => mark({ saved: "yes" })} className="flex-1 rounded-lg border border-emerald-400/30 bg-emerald-400/10 py-1.5 text-[10px] text-emerald-200">
              لقيته في التنزيلات
            </button>
            <button onClick={() => mark({ saved: "no" })} className="flex-1 rounded-lg border border-rose-400/30 bg-rose-400/10 py-1.5 text-[10px] text-rose-200">
              مش لقيته
            </button>
          </div>
          <button onClick={() => mark({ opened: "yes" })} className="w-full rounded-lg border border-white/10 py-1.5 text-[10px] text-slate-300">
            فتحت الملف بعد كده
          </button>
        </div>
      )}

      <div className="mt-3 rounded-xl border border-amber-400/25 bg-amber-400/[0.06] p-2.5 text-[10px] leading-relaxed text-amber-100/85">
        الملف نصي غير تنفيذي. التنزيل ≠ التشغيل، والتشغيل ≠ صلاحيات. المتصفح بيعرض كل تنزيل في شريط
        التنزيلات — مفيش إخفاء.
      </div>
    </div>
  );
}
