"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { STAGES, STATE_LABEL, type StageState } from "@/lib/stages";
import DeviceProfile from "@/components/DeviceProfile";

type Snapshot = {
  session: {
    id: string;
    createdAt: string;
    status: string;
    currentStage: number;
    ip: string | null;
    country: string | null;
    city: string | null;
    userAgent: string | null;
    deviceHash: string | null;
    label: string | null;
  };
  stages: { index: number; state: StageState; evidence: string[] }[];
  events: { id: string; ts: string; level: string; source: string; title: string; detail: string | null }[];
  fingerprint: any;
  device: { hash: string; visits: number; firstSeen: string; lastSeen: string; label: string | null } | null;
  counts: { events: number; fingerprints: number };
};

const stateStyle: Record<StageState, string> = {
  locked: "border-white/10 bg-white/[0.02] text-slate-500",
  running: "border-cyan-400/40 bg-cyan-400/[0.07] text-cyan-200",
  passed: "border-emerald-400/40 bg-emerald-400/[0.07] text-emerald-200",
  blocked: "border-rose-400/40 bg-rose-400/[0.06] text-rose-200",
};

const stateDot: Record<StageState, string> = {
  locked: "bg-slate-600",
  running: "bg-cyan-400 animate-pulse",
  passed: "bg-emerald-400",
  blocked: "bg-rose-400",
};

function timeOf(ts: string) {
  try {
    return new Date(ts).toLocaleTimeString("ar-EG", { hour12: false });
  } catch {
    return "";
  }
}

export default function Dashboard({ initialSessionId }: { initialSessionId?: string }) {
  const [id, setId] = useState<string | null>(initialSessionId ?? null);
  const [snap, setSnap] = useState<Snapshot | null>(null);
  const [live, setLive] = useState(false);
  const [sessions, setSessions] = useState<any[]>([]);
  const [devices, setDevices] = useState<any[]>([]);
  const [view, setView] = useState<"attack" | "defense">("attack");
  const esRef = useRef<EventSource | null>(null);

  const loadSessions = useCallback(async () => {
    const json = await fetch("/api/sessions").then((r) => r.json()).catch(() => null);
    if (json?.sessions) {
      setSessions(json.sessions);
      if (!id && json.sessions.length) {
        const withDevice = json.sessions.find((x: any) => x.deviceHash);
        setId((withDevice ?? json.sessions[0]).id);
      }
    }
  }, [id]);

  useEffect(() => {
    loadSessions();
  }, [loadSessions]);

  useEffect(() => {
    fetch("/api/devices")
      .then((r) => (r.ok ? r.json() : null))
      .then((j) => j?.devices && setDevices(j.devices))
      .catch(() => {});
  }, [snap?.session?.id]);

  useEffect(() => {
    if (!id) return;
    let alive = true;
    const connect = () => {
      esRef.current?.close();
      const es = new EventSource(`/api/session/${id}/stream`);
      esRef.current = es;
      es.onopen = () => alive && setLive(true);
      es.onmessage = (e) => {
        try {
          setSnap(JSON.parse(e.data));
          setLive(true);
        } catch {}
      };
      es.onerror = () => setLive(false);
    };
    connect();
    const fallback = setInterval(async () => {
      if (!alive) return;
      const json = await fetch(`/api/session/${id}`).then((r) => r.json()).catch(() => null);
      if (json?.session) setSnap(json);
    }, 6000);
    return () => {
      alive = false;
      clearInterval(fallback);
      esRef.current?.close();
    };
  }, [id]);

  const control = async (action: string) => {
    if (!id) return;
    const res = await fetch(`/api/session/${id}/control`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action }),
    }).then((r) => r.json());
    if (res?.sessionId && res.sessionId !== id) setId(res.sessionId);
    loadSessions();
  };

  const stages = useMemo(() => {
    const map = new Map((snap?.stages ?? []).map((s) => [s.index, s]));
    return STAGES.map((def) => ({
      def,
      state: (map.get(def.index)?.state ?? "locked") as StageState,
      evidence: map.get(def.index)?.evidence ?? [],
    }));
  }, [snap]);

  const passed = stages.filter((s) => s.state === "passed").length;
  const blocked = stages.filter((s) => s.state === "blocked").length;
  const fp = snap?.fingerprint;

  return (
    <main className="min-h-screen bg-grid">
      <div className="glow min-h-screen">
        <div className="mx-auto max-w-7xl px-5 py-6">
          <header className="mb-6 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-cyan-400 to-indigo-500 text-lg font-black text-slate-950">
                W
              </div>
              <div>
                <h1 className="text-lg font-black">Web-to-Device Attack — الداشبورد الحيّ</h1>
                <p className="text-[11px] text-slate-400">
                  {snap ? `جلسة ${snap.session.id.slice(-8)} · ${snap.session.label ?? "جهاز غير معروف"}` : "بيحمّل…"}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <span
                className={`flex items-center gap-2 rounded-full border px-3 py-1.5 text-[11px] ${
                  live ? "border-emerald-400/40 bg-emerald-400/10 text-emerald-300" : "border-white/10 text-slate-400"
                }`}
              >
                <span className={`h-1.5 w-1.5 rounded-full ${live ? "bg-emerald-400" : "bg-slate-500"}`} />
                {live ? "بث مباشر (SSE)" : "إعادة اتصال…"}
              </span>
              <a href="/" className="rounded-full border border-white/15 px-3 py-1.5 text-[11px] text-slate-300 hover:bg-white/5">
                افتح الموقع
              </a>
              <a href="/dashboard/devices" className="rounded-full border border-white/15 px-3 py-1.5 text-[11px] text-slate-300 hover:bg-white/5">
                الأجهزة
              </a>
              {id && (
                <a href={`/dashboard/session/${id}/report`} className="rounded-full border border-white/15 px-3 py-1.5 text-[11px] text-slate-300 hover:bg-white/5">
                  تقرير الجلسة
                </a>
              )}
              <a href="/dashboard/techniques" className="rounded-full border border-white/15 px-3 py-1.5 text-[11px] text-slate-300 hover:bg-white/5">
                مرجع التقنيات
              </a>
              <a href="/dashboard/attacks" className="rounded-full border border-white/15 px-3 py-1.5 text-[11px] text-slate-300 hover:bg-white/5">
                الديموهات
              </a>
              <a href="/dashboard/tools" className="rounded-full border border-white/15 px-3 py-1.5 text-[11px] text-slate-300 hover:bg-white/5">
                دليل الأدوات
              </a>
              <a href="/runbook" className="rounded-full border border-white/15 px-3 py-1.5 text-[11px] text-slate-300 hover:bg-white/5">
                دليل العرض
              </a>
            </div>
          </header>

          <div className="mb-5 grid grid-cols-2 gap-3 md:grid-cols-4">
            {[
              { label: "مراحل اتخطت", value: passed, color: "text-emerald-300" },
              { label: "حدود أمنية منعت", value: blocked, color: "text-rose-300" },
              { label: "أحداث مسجلة", value: snap?.counts?.events ?? 0, color: "text-cyan-300" },
              { label: "زيارات الجهاز", value: snap?.device?.visits ?? 0, color: "text-amber-300" },
            ].map((s) => (
              <div key={s.label} className="card p-4">
                <div className={`text-2xl font-black ${s.color}`}>{s.value}</div>
                <div className="mt-1 text-[11px] text-slate-500">{s.label}</div>
              </div>
            ))}
          </div>

          <div className="grid gap-5 lg:grid-cols-[1.65fr_1fr]">
            <section className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-sm font-bold text-slate-300">سلسلة المراحل</h2>
                  <div className="mt-1 flex items-center gap-3 text-[9.5px] text-slate-500">
                    <span className="flex items-center gap-1"><span className="h-1.5 w-1.5 rounded-full bg-emerald-400" /> حقيقي — من الجهاز فعلاً</span>
                    <span className="flex items-center gap-1"><span className="h-1.5 w-1.5 rounded-full bg-violet-400" /> محاكاة — سيناريو نظري بمرجع CVE</span>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <div className="flex rounded-lg border border-white/10 p-0.5 text-[10.5px]">
                    <button
                      onClick={() => setView("attack")}
                      className={`rounded-md px-2.5 py-1 ${view === "attack" ? "bg-rose-400/15 text-rose-200" : "text-slate-500"}`}
                    >
                      الهجوم
                    </button>
                    <button
                      onClick={() => setView("defense")}
                      className={`rounded-md px-2.5 py-1 ${view === "defense" ? "bg-sky-400/15 text-sky-200" : "text-slate-500"}`}
                    >
                      🛡 Blue Team
                    </button>
                  </div>
                  <span className="text-[11px] text-slate-500">
                    {snap?.session.currentStage ?? 0} / 10
                  </span>
                </div>
              </div>

              {stages.map(({ def, state, evidence }) => (
                <div key={def.index} className={`rounded-2xl border p-4 transition-colors ${stateStyle[state]}`}>
                  <div className="flex items-start gap-3">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-black/30 text-xs font-bold">
                      {String(def.index).padStart(2, "0")}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-[14px] font-bold text-slate-100">{def.title}</h3>
                        <span className="flex items-center gap-1.5 rounded-full border border-white/10 bg-black/20 px-2 py-0.5 text-[10px]">
                          <span className={`h-1.5 w-1.5 rounded-full ${stateDot[state]}`} />
                          {STATE_LABEL[state]}
                        </span>
                      </div>
                      <p className="mt-1 text-[11.5px] text-slate-400">{def.subtitle}</p>

                      {state !== "locked" && evidence.length > 0 && (
                        <ul className="mt-2 space-y-1">
                          {evidence.map((e, i) => (
                            <li key={i} className="mono break-words text-[10.5px] leading-relaxed text-slate-400">
                              <span className="text-slate-600">›</span> {e}
                            </li>
                          ))}
                        </ul>
                      )}

                      {def.sim && (
                        <div className="mt-3 rounded-xl border border-dashed border-violet-400/40 bg-violet-400/[0.06] p-3">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="rounded-full border border-violet-400/40 bg-violet-400/15 px-2 py-0.5 text-[9.5px] font-bold text-violet-200">
                              محاكاة — مش تنفيذ
                            </span>
                            <span className="text-[11px] font-bold text-violet-100">{def.sim.title}</span>
                          </div>
                          <p className="mt-2 text-[11px] leading-relaxed text-slate-400">{def.sim.scenario}</p>
                          <div className="mt-2 grid gap-1 text-[10.5px]">
                            <div><span className="text-slate-500">نوع الثغرة: </span><span className="text-slate-300">{def.sim.vulnType}</span></div>
                            <div><span className="text-slate-500">المرجع: </span><span className="mono text-slate-300">{def.sim.reference}</span></div>
                          </div>
                          <p className="mt-2 text-[9.5px] text-violet-300/70">
                            السيناريو ده نظري: مش اتنفذ هنا، ومش هيتم. مكتوب للمقارنة الأكاديمية بس.
                          </p>
                        </div>
                      )}

                      {view === "defense" && state !== "locked" && (
                        <div className="mt-3 rounded-xl border border-sky-400/20 bg-sky-400/[0.06] p-3">
                          <div className="text-[11px] font-bold text-sky-200">🛡 إزاي تتكشف</div>
                          <p className="mt-1 text-[11px] leading-relaxed text-slate-400">{def.detect}</p>
                          <div className="mt-2 text-[11px] font-bold text-sky-200">الإعداد اللي بيمنعها</div>
                          <p className="mt-1 text-[11px] leading-relaxed text-slate-400">{def.prevent}</p>
                        </div>
                      )}

                      {state === "blocked" && view === "attack" && (
                        <div className="mt-3 rounded-xl border border-rose-400/20 bg-rose-400/[0.06] p-3">
                          <div className="text-[11px] font-bold text-rose-200">
                            الحد الأمني: {def.boundary}
                          </div>
                          <p className="mt-1 text-[11px] leading-relaxed text-slate-400">{def.why}</p>
                          <details className="mt-2">
                            <summary className="cursor-pointer text-[10.5px] text-slate-500 hover:text-slate-300">
                              إيه اللي كان هيتغير لو الصلاحيات كانت مسموحة؟
                            </summary>
                            <p className="mt-1 text-[10.5px] leading-relaxed text-slate-400">{def.wouldChange}</p>
                          </details>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </section>

            <aside className="space-y-4">
              <div className="card p-4">
                <div className="mb-3 flex items-center justify-between">
                  <h3 className="text-sm font-bold">لوحة المقارنة الحيّة</h3>
                  <a href="/dashboard/devices" className="text-[10px] text-cyan-300 hover:underline">
                    كل الأجهزة ({devices.length})
                  </a>
                </div>
                {devices.length === 0 ? (
                  <p className="text-[11px] text-slate-500">مفيش أجهزة بعد.</p>
                ) : (
                  <div className="space-y-2">
                    {devices
                      .slice()
                      .sort((a, b) => b.score - a.score)
                      .slice(0, 5)
                      .map((d) => (
                        <a
                          key={d.hash}
                          href={`/dashboard/devices/${d.hash}`}
                          className="block rounded-lg border border-white/5 p-2 hover:bg-white/[0.03]"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="truncate text-[11px] text-slate-200">{d.model || d.label || "جهاز"}</span>
                            <span className={`text-[11px] font-bold ${d.score >= 70 ? "text-rose-300" : d.score >= 45 ? "text-amber-300" : "text-emerald-300"}`}>
                              {d.score}
                            </span>
                          </div>
                          <div className="mt-1 h-1 w-full overflow-hidden rounded-full bg-white/10">
                            <div
                              className={`h-full rounded-full ${d.score >= 70 ? "bg-rose-400" : d.score >= 45 ? "bg-amber-400" : "bg-emerald-400"}`}
                              style={{ width: `${d.score}%` }}
                            />
                          </div>
                          <div className="mt-1 flex justify-between text-[9.5px] text-slate-500">
                            <span>{d.osVersion ?? "—"} · {d.visits} زيارة</span>
                            <span>من بين {d.oneIn.toLocaleString("en-US")}</span>
                          </div>
                        </a>
                      ))}
                  </div>
                )}
              </div>

              <div className="card p-4">
                <div className="mb-3 flex items-center justify-between">
                  <h3 className="text-sm font-bold">الجهاز</h3>
                  {snap?.device && snap.device.visits > 1 && (
                    <span className="rounded-full bg-amber-400/15 px-2 py-0.5 text-[10px] text-amber-300">
                      جهاز معروف — زيارة {snap.device.visits}
                    </span>
                  )}
                </div>
                {fp ? (
                  <div className="space-y-1.5 text-[11px]">
                    {[
                      ["الموديل", fp?.uaData?.highEntropy?.model],
                      ["إصدار النظام", fp?.uaData?.highEntropy?.platformVersion],
                      ["المعمارية", `${fp?.uaData?.highEntropy?.architecture ?? "—"}/${fp?.uaData?.highEntropy?.bitness ?? "—"}`],
                      ["الشاشة", `${fp?.screen?.width}×${fp?.screen?.height} @${fp?.screen?.dpr}x`],
                      ["اللغة", fp?.core?.language],
                      ["المنطقة الزمنية", fp?.core?.timezone],
                      ["IP", snap?.session.ip],
                      ["Canvas", fp?.canvas?.hash],
                      ["WebGL", fp?.webgl?.unmaskedRenderer || fp?.webgl?.renderer],
                      ["Audio", fp?.audio?.hash],
                      ["خطوط", fp?.fonts?.count],
                      ["البطارية", fp?.battery?.supported ? `${fp.battery.level}%` : "غير متاح"],
                      ["WebRTC mDNS", `${fp?.webrtc?.mdnsCount ?? 0} / ${fp?.webrtc?.candidates?.length ?? 0}`],
                      ["بصمة الجهاز", snap?.session.deviceHash],
                    ].map(([k, v]) => (
                      <div key={String(k)} className="flex items-start justify-between gap-2 border-b border-white/5 pb-1.5 last:border-0">
                        <span className="text-slate-500">{k}</span>
                        <span className="mono max-w-[62%] break-words text-left text-slate-200">{String(v ?? "—")}</span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-[11px] leading-relaxed text-slate-500">
                    لسه مفيش بصمة. افتح الموقع من الموبايل واترك الصفحة ثانيتين.
                  </p>
                )}
              </div>

              <div className="card p-4">
                <details>
                  <summary className="cursor-pointer text-sm font-bold">بروفايل الجهاز الكامل</summary>
                  <div className="mt-3">
                    {fp ? (
                      <DeviceProfile fp={fp} compact />
                    ) : (
                      <p className="text-[11px] text-slate-500">لسه مفيش بصمة.</p>
                    )}
                  </div>
                </details>
              </div>

              <div className="card p-4">
                <h3 className="mb-3 text-sm font-bold">التحكم</h3>
                <div className="grid grid-cols-2 gap-2">
                  <button onClick={() => control("pause")} className="rounded-xl border border-white/10 bg-white/5 py-2 text-[11px] hover:bg-white/10">
                    إيقاف مؤقت
                  </button>
                  <button onClick={() => control("resume")} className="rounded-xl border border-white/10 bg-white/5 py-2 text-[11px] hover:bg-white/10">
                    تشغيل
                  </button>
                  <button onClick={() => control("advance")} className="rounded-xl border border-white/10 bg-white/5 py-2 text-[11px] hover:bg-white/10">
                    إعادة تقييم
                  </button>
                  <button onClick={() => control("reset")} className="rounded-xl border border-rose-400/30 bg-rose-400/10 py-2 text-[11px] text-rose-200 hover:bg-rose-400/20">
                    إعادة تشغيل
                  </button>
                </div>
                {sessions.length > 1 && (
                  <div className="mt-3">
                    <div className="mb-1 text-[10px] text-slate-500">جلسات حديثة</div>
                    <select
                      value={id ?? ""}
                      onChange={(e) => setId(e.target.value)}
                      className="w-full rounded-lg border border-white/10 bg-slate-900 px-2 py-1.5 text-[11px]"
                    >
                      {sessions.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.label ?? "جهاز"} · {s.id.slice(-6)} · {s.currentStage}/10
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </div>

              <div className="card p-4">
                <div className="mb-2 flex items-center justify-between">
                  <h3 className="text-sm font-bold">سجل الأحداث</h3>
                  <span className="text-[10px] text-slate-500">{snap?.events?.length ?? 0}</span>
                </div>
                <div className="scroll-thin max-h-[420px] space-y-2 overflow-y-auto pl-1">
                  {(snap?.events ?? []).map((e) => (
                    <div key={e.id} className="flex gap-2">
                      <span
                        className={`mt-1 h-1.5 w-1.5 shrink-0 rounded-full ${
                          e.level === "success" ? "bg-emerald-400" : e.level === "danger" ? "bg-rose-400" : e.level === "warn" ? "bg-amber-400" : "bg-slate-500"
                        }`}
                      />
                      <div className="min-w-0">
                        <div className="text-[11px] text-slate-200">{e.title}</div>
                        {e.detail && <div className="mono break-words text-[10px] text-slate-500">{e.detail}</div>}
                        <div className="text-[9.5px] text-slate-600">
                          {timeOf(e.ts)} · {e.source}
                        </div>
                      </div>
                    </div>
                  ))}
                  {!snap?.events?.length && <p className="text-[11px] text-slate-500">لسه مفيش أحداث.</p>}
                </div>
              </div>
            </aside>
          </div>

          <p className="mt-6 text-center text-[10px] text-slate-600">
            كل الأرقام دي من الجهاز اللي فتح الموقع فعليًا — مفيش محاكاة ولا بيانات مكتوبة.
          </p>
        </div>
      </div>
    </main>
  );
}
