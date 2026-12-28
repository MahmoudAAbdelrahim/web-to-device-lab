"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { collectFingerprint, type Dict } from "@/lib/fingerprint";
import { scoreFingerprint, HARDENING_TIPS, type Uniqueness } from "@/lib/uniqueness";
import DeviceProfile from "@/components/DeviceProfile";
import PermissionCenter from "@/components/PermissionCenter";

export default function DevicePage() {
  const [fp, setFp] = useState<Dict | null>(null);
  const [uniq, setUniq] = useState<Uniqueness | null>(null);
  const [prev, setPrev] = useState<Uniqueness | null>(null);
  const [busy, setBusy] = useState(false);
  const [sessionId, setSessionId] = useState<string | null>(null);

  const run = useCallback(async () => {
    setBusy(true);
    try {
      const data = await collectFingerprint();
      const next = scoreFingerprint(data);
      setPrev(uniq);
      setFp(data);
      setUniq(next);
    } finally {
      setBusy(false);
    }
  }, [uniq]);

  useEffect(() => {
    fetch("/api/session", { method: "POST" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => d?.id && setSessionId(d.id))
      .catch(() => {});
  }, []);

  useEffect(() => {
    run();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const delta = prev && uniq ? uniq.score - prev.score : null;

  return (
    <main className="min-h-screen bg-grid">
      <div className="glow min-h-screen">
        <div className="mx-auto max-w-4xl px-5 py-8">
          <div className="mb-6 flex items-center justify-between">
            <Link href="/" className="text-xs text-slate-400 hover:text-white">← الموقع</Link>
            <Link href="/dashboard" className="rounded-full border border-white/15 px-3 py-1.5 text-[11px] text-slate-300">
              الداشبورد
            </Link>
          </div>

          <h1 className="text-2xl font-black">بروفايل الجهاز الكامل</h1>
          <p className="mt-2 text-[12.5px] leading-relaxed text-slate-400">
            كل حاجة المتصفح بيسمح بقراءتها من غير أي صلاحية. مفيش مسح للشبكة، ومفيش طلب لعنوان خارجي.
          </p>

          {uniq && (
            <div className="card mt-5 p-5">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <div className="text-[11px] text-slate-500">درجة التعرّف (Uniqueness Score)</div>
                  <div className="mt-1 flex items-end gap-3">
                    <span className={`text-4xl font-black ${uniq.score >= 70 ? "text-rose-300" : uniq.score >= 45 ? "text-amber-300" : "text-emerald-300"}`}>
                      {uniq.score}
                    </span>
                    <span className="pb-1 text-[11px] text-slate-400">/ 100 · {uniq.verdict}</span>
                  </div>
                  <div className="mt-2 text-[11.5px] text-slate-300">
                    ممكن يتعرّف على الجهاز من بين <span className="font-bold text-cyan-300">{uniq.oneIn.toLocaleString("en-US")}</span> جهاز تقريبًا.
                  </div>
                  {delta !== null && (
                    <div className={`mt-2 rounded-lg px-2.5 py-1.5 text-[11px] ${delta < 0 ? "bg-emerald-400/10 text-emerald-300" : delta > 0 ? "bg-rose-400/10 text-rose-300" : "bg-white/5 text-slate-400"}`}>
                      قبل: {prev?.score} → بعد: {uniq.score} ({delta > 0 ? "+" : ""}{delta})
                    </div>
                  )}
                </div>
                <button
                  onClick={run}
                  disabled={busy}
                  className="rounded-xl bg-gradient-to-l from-cyan-400 to-indigo-500 px-4 py-2.5 text-xs font-bold text-slate-950 disabled:opacity-50"
                >
                  {busy ? "بيفحص…" : "افحص تاني"}
                </button>
              </div>

              <div className="mt-4 space-y-1.5">
                {uniq.factors.map((f) => (
                  <div key={f.label} className="flex items-center gap-3">
                    <span className="w-40 shrink-0 text-[11px] text-slate-400">{f.label}</span>
                    <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/10">
                      <div className="h-full rounded-full bg-cyan-400/70" style={{ width: `${(f.points / f.max) * 100}%` }} />
                    </div>
                    <span className="w-12 text-left text-[10px] text-slate-500">{f.points}/{f.max}</span>
                    <span className="mono hidden w-56 truncate text-[9.5px] text-slate-600 md:block" title={f.note}>{f.note}</span>
                  </div>
                ))}
              </div>
              <p className="mt-3 text-[10px] leading-relaxed text-slate-600">
                الحساب شفاف: كل عامل له وزن ثابت، والدرجة = مجموع النقاط ÷ مجموع الأوزان × 100.
                «من بين N» تقدير تقريبي مش إحصائية.
              </p>
            </div>
          )}

          <div className="card mt-4 p-4">
            <h2 className="mb-3 text-sm font-bold">وضع التحصين — إيه اللي يقلل الدرجة</h2>
            <div className="space-y-2">
              {HARDENING_TIPS.map((t) => (
                <div key={t.tip} className="rounded-lg border border-white/5 p-2.5">
                  <div className="text-[11.5px] text-slate-200">{t.tip}</div>
                  <div className="text-[10.5px] text-slate-500">{t.effect}</div>
                </div>
              ))}
            </div>
          </div>

          <div className="card mt-4 p-4">
            <h2 className="mb-3 text-sm font-bold">مركز اختبار الصلاحيات</h2>
            {sessionId ? (
              <PermissionCenter sessionId={sessionId} />
            ) : (
              <div className="py-6 text-center text-xs text-slate-500">بيجهّز جلسة…</div>
            )}
          </div>

          <div className="card mt-4 p-4">
            {fp ? <DeviceProfile fp={fp} /> : <div className="py-10 text-center text-xs text-slate-500">بيجمع البيانات…</div>}
          </div>
        </div>
      </div>
    </main>
  );
}
