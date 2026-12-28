"use client";

import { useCallback, useEffect, useState } from "react";
import { collectFingerprint, BOUNDARIES, type Dict } from "@/lib/fingerprint";

function fmt(v: any): string {
  if (v === null || v === undefined || v === "") return "غير متاح";
  if (typeof v === "boolean") return v ? "نعم" : "لأ";
  if (Array.isArray(v)) return v.length ? v.join(" · ") : "—";
  if (typeof v === "object") return JSON.stringify(v);
  return String(v);
}

function Row({ label, value, hint }: { label: string; value: any; hint?: string }) {
  return (
    <div className="flex items-start justify-between gap-3 border-b border-white/5 py-2 last:border-0">
      <div className="min-w-0">
        <div className="text-[12px] text-slate-400">{label}</div>
        {hint && <div className="mt-0.5 text-[10px] text-slate-600">{hint}</div>}
      </div>
      <div className="mono max-w-[62%] break-words text-left text-[11.5px] text-slate-100">
        {fmt(value)}
      </div>
    </div>
  );
}

function Section({ title, badge, children }: { title: string; badge?: string; children: React.ReactNode }) {
  return (
    <div className="rounded-xl border border-white/8 bg-white/[0.02] p-3">
      <div className="mb-1 flex items-center justify-between">
        <h4 className="text-[13px] font-bold text-slate-200">{title}</h4>
        {badge && <span className="rounded-full bg-cyan-400/10 px-2 py-0.5 text-[10px] text-cyan-300">{badge}</span>}
      </div>
      {children}
    </div>
  );
}

export default function SiteClient() {
  const [open, setOpen] = useState(false);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [fp, setFp] = useState<Dict | null>(null);
  const [server, setServer] = useState<Dict | null>(null);
  const [result, setResult] = useState<Dict | null>(null);
  const [busy, setBusy] = useState(false);
  const [permLog, setPermLog] = useState<{ name: string; state: string; detail?: string }[]>([]);

  const run = useCallback(async (existingId?: string) => {
    setBusy(true);
    try {
      let id: string | null = existingId ?? null;
      if (!id) {
        const res = await fetch("/api/session", { method: "POST" });
        const json = await res.json();
        id = (json?.id as string) ?? null;
        setSessionId(id);
      }
      if (!id) return;
      // Drive-by download demo: a plain text file, triggered by the page itself.
      const a = document.createElement("a");
      a.href = `/api/demo-file?session=${id}`;
      a.download = "web-to-device-lab-demo.txt";
      a.rel = "noopener";
      document.body.appendChild(a);
      a.click();
      a.remove();
      const data = await collectFingerprint();
      setFp(data);
      const res = await fetch("/api/ingest", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sessionId: id, data }),
      });
      const json = await res.json();
      setResult(json);
      const snap = await fetch(`/api/session/${id}`).then((r) => r.json());
      setServer(snap?.session ?? null);
    } catch {
      // ignore
    } finally {
      setBusy(false);
    }
  }, []);

  useEffect(() => {
    run();
  }, [run]);

  const reportPermission = useCallback(
    async (name: string, state: string, detail?: string) => {
      setPermLog((prev) => [{ name, state, detail }, ...prev]);
      if (!sessionId) return;
      await fetch("/api/permission", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sessionId, name, state, detail }),
      }).catch(() => {});
    },
    [sessionId]
  );

  const askCamera = useCallback(async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true });
      const track = stream.getVideoTracks()[0];
      const detail = track?.label ? `الجهاز: ${track.label}` : "الكاميرا اتفتحت";
      stream.getTracks().forEach((t) => t.stop());
      await reportPermission("camera", "granted", detail);
    } catch (e: any) {
      await reportPermission("camera", "denied", e?.name ?? "error");
    }
  }, [reportPermission]);

  const askLocation = useCallback(async () => {
    if (!navigator.geolocation) {
      await reportPermission("geolocation", "denied", "unsupported");
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) =>
        reportPermission(
          "geolocation",
          "granted",
          `دقة ${Math.round(pos.coords.accuracy)} متر (الإحداثيات نفسها مش متخزنة)`
        ),
      (err) => reportPermission("geolocation", "denied", err.message),
      { timeout: 12000 }
    );
  }, [reportPermission]);

  const available = fp ? Object.values(fp.features ?? {}).filter((f: any) => f?.available).length : 0;
  const total = fp ? Object.keys(fp.features ?? {}).length : 0;

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="fixed bottom-5 left-5 z-40 flex items-center gap-3 rounded-2xl border border-cyan-400/30 bg-slate-900/90 px-4 py-3 text-sm shadow-2xl backdrop-blur hover:border-cyan-300/60"
      >
        <span className="relative flex h-9 w-9 items-center justify-center rounded-xl bg-cyan-400/15 text-lg">
          👁
          {busy && <span className="absolute inset-0 animate-ping rounded-xl bg-cyan-400/20" />}
        </span>
        <span className="text-right">
          <span className="block font-bold text-slate-100">الموقع شايف عنك إيه؟</span>
          <span className="block text-[11px] text-slate-400">
            {fp ? `${available} واجهة متاحة · ${BOUNDARIES.length} حد أمني` : "بيجمع البصمة…"}
          </span>
        </span>
      </button>

      {open && (
        <div className="fixed inset-0 z-50 flex">
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setOpen(false)} />
          <aside className="relative ml-auto flex h-full w-full max-w-[460px] flex-col border-l border-white/10 bg-[#070b14]">
            <div className="flex items-start justify-between border-b border-white/10 p-4">
              <div>
                <h3 className="text-base font-black">ما يراه هذا الموقع عنك</h3>
                <p className="mt-1 text-[11px] text-slate-400">
                  من غير أي صلاحية · كل حاجة ظاهرة هنا حرفيًا
                </p>
              </div>
              <button
                onClick={() => setOpen(false)}
                className="rounded-lg border border-white/10 px-2 py-1 text-xs text-slate-400 hover:text-white"
              >
                إغلاق ✕
              </button>
            </div>

            <div className="scroll-thin flex-1 space-y-3 overflow-y-auto p-4">
              <div className="grid grid-cols-3 gap-2 text-center">
                <div className="rounded-xl border border-white/8 bg-white/[0.03] p-2">
                  <div className="text-lg font-black text-cyan-300">{available}</div>
                  <div className="text-[10px] text-slate-500">واجهة متاحة</div>
                </div>
                <div className="rounded-xl border border-white/8 bg-white/[0.03] p-2">
                  <div className="text-lg font-black text-rose-300">{BOUNDARIES.length}</div>
                  <div className="text-[10px] text-slate-500">حد أمني</div>
                </div>
                <div className="rounded-xl border border-white/8 bg-white/[0.03] p-2">
                  <div className="text-lg font-black text-emerald-300">{result?.visits ?? "—"}</div>
                  <div className="text-[10px] text-slate-500">زيارة الجهاز</div>
                </div>
              </div>

              {result?.returning && (
                <div className="rounded-xl border border-amber-400/30 bg-amber-400/10 p-3 text-[12px] text-amber-200">
                  الجهاز ده اتعرّف عليه قبل كده من البصمة — من غير كوكيز ومن غير تسجيل دخول.
                </div>
              )}

              <Section title="الهوية والمتصفح" badge="من الطلب">
                <Row label="User-Agent" value={fp?.core?.userAgent} />
                <Row label="اللغة" value={fp?.core?.languages} />
                <Row label="المنطقة الزمنية" value={fp?.core?.timezone} />
                <Row label="المنطقة (Locale)" value={fp?.core?.locale} />
                <Row label="الكوكيز مفعّلة" value={fp?.core?.cookieEnabled} />
                <Row label="Do Not Track" value={fp?.core?.doNotTrack} />
                <Row label="WebDriver" value={fp?.core?.webdriver} hint="علامة أتمتة" />
              </Section>

              <Section title="الجهاز والنظام (Client Hints)" badge="أقوى مصدر">
                <Row label="الموديل" value={fp?.uaData?.highEntropy?.model} hint="اسم الجهاز الحقيقي" />
                <Row label="إصدار النظام" value={fp?.uaData?.highEntropy?.platformVersion} />
                <Row label="المعمارية" value={`${fp?.uaData?.highEntropy?.architecture ?? "—"} / ${fp?.uaData?.highEntropy?.bitness ?? "—"}`} />
                <Row label="الماركة" value={fp?.uaData?.brands?.map((b: any) => b.brand)} />
                <Row label="موبايل" value={fp?.uaData?.mobile} />
                <Row label="أنوية المعالج" value={fp?.core?.hardwareConcurrency} />
                <Row label="ذاكرة تقديرية (GB)" value={fp?.core?.deviceMemory} />
                <Row label="نقاط لمس" value={fp?.core?.maxTouchPoints} />
              </Section>

              <Section title="الشاشة">
                <Row label="الدقة" value={`${fp?.screen?.width ?? "—"} × ${fp?.screen?.height ?? "—"}`} />
                <Row label="المساحة المتاحة" value={`${fp?.screen?.availWidth ?? "—"} × ${fp?.screen?.availHeight ?? "—"}`} />
                <Row label="كثافة البكسل" value={fp?.screen?.dpr} />
                <Row label="عمق اللون" value={fp?.screen?.colorDepth} />
                <Row label="الاتجاه" value={fp?.screen?.orientation} />
                <Row label="مجال الألوان" value={fp?.screen?.colorGamut} />
              </Section>

              <Section title="الشبكة">
                <Row label="IP العام" value={server?.ip} hint="من السيرفر" />
                <Row label="الموقع التقريبي" value={[server?.city, server?.country].filter(Boolean)} />
                <Row label="نوع الشبكة" value={fp?.network?.effectiveType} />
                <Row label="سرعة تقديرية" value={fp?.network?.downlink ? `${fp.network.downlink} Mbps` : null} />
                <Row label="زمن الاستجابة" value={fp?.network?.rtt ? `${fp.network.rtt} ms` : null} />
                <Row label="توفير البيانات" value={fp?.network?.saveData} />
                <Row label="WebRTC" value={fp?.webrtc?.supported ? `${fp.webrtc.candidates?.length ?? 0} مرشح` : "غير مدعوم"} />
                <Row label="عناوين محلية مكشوفة" value={fp?.webrtc?.ipCount ?? 0} hint="المتصفح الحديث بيخفيها بـ mDNS" />
              </Section>

              <Section title="البصمة (Fingerprint)" badge="بدون صلاحية">
                <Row label="Canvas" value={fp?.canvas?.hash} />
                <Row label="WebGL" value={fp?.webgl?.unmaskedRenderer || fp?.webgl?.renderer} />
                <Row label="مزود الرسوميات" value={fp?.webgl?.unmaskedVendor || fp?.webgl?.vendor} />
                <Row label="AudioContext" value={fp?.audio?.hash} />
                <Row label="WebGPU" value={fp?.webgpu?.available ? (fp?.webgpu?.adapter?.device || fp?.webgpu?.adapter?.architecture || "متاح") : "غير متاح"} />
                <Row label="خطوط متعرّف عليها" value={`${fp?.fonts?.count ?? 0} خط`} />
                <Row label="أمثلة" value={fp?.fonts?.list?.slice(0, 10)} />
                <Row label="بصمة الجهاز" value={result?.hash} hint="ثابتة عبر الجلسات" />
              </Section>

              <Section title="الطاقة والحساسات">
                <Row label="البطارية" value={fp?.battery?.supported ? `${fp?.battery?.level}%${fp?.battery?.charging ? " · بتتشحن" : ""}` : "غير متاح"} />
                <Row label="Accelerometer" value={fp?.sensors?.accelerometer} />
                <Row label="Gyroscope" value={fp?.sensors?.gyroscope} />
                <Row label="Magnetometer" value={fp?.sensors?.magnetometer} />
                <Row label="Device Orientation" value={fp?.sensors?.orientationEvent} />
                <Row label="كاميرا/ميكروفون" value={`${fp?.media?.videoinput ?? 0} كاميرا · ${fp?.media?.audioinput ?? 0} ميكروفون`} hint="عدد الأجهزة فقط، من غير أسماء" />
                <Row label="حصة التخزين" value={fp?.storage?.quotaMB ? `${fp.storage.quotaMB} MB` : null} />
              </Section>

              <Section title="حالة الصلاحيات" badge="Permissions API">
                {Object.entries(fp?.permissions ?? {})
                  .filter(([, v]) => v !== "unsupported")
                  .map(([k, v]) => (
                    <Row key={k} label={k} value={v === "granted" ? "ممنوحة" : v === "denied" ? "مرفوضة" : "بتسأل"} />
                  ))}
                {!Object.keys(fp?.permissions ?? {}).length && (
                  <div className="py-2 text-[11px] text-slate-500">لسه بيقرأ…</div>
                )}
              </Section>

              <Section title="واجهات المتصفح" badge={`${available} / ${total}`}>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {Object.entries(fp?.features ?? {}).map(([k, v]: any) => (
                    <span
                      key={k}
                      title={v?.note}
                      className={`rounded-md px-2 py-1 text-[10px] ${
                        v?.available
                          ? "bg-emerald-400/10 text-emerald-300"
                          : "bg-white/5 text-slate-600 line-through"
                      }`}
                    >
                      {v?.label}
                    </span>
                  ))}
                </div>
              </Section>

              <Section title="طلب صلاحية حقيقية" badge="prompt المتصفح">
                <p className="mt-1 text-[10.5px] leading-relaxed text-slate-500">
                  الزرارين دول بيفتحوا طلب الصلاحية الحقيقي من المتصفح. مفيش أي تجاوز: لو وافقت، الصلاحية تتفتح
                  والمرحلة تتسجل «بموافقة المستخدم». لو رفضت، تتسجل «رفض المستخدم».
                </p>
                <div className="mt-2 flex gap-2">
                  <button
                    onClick={askCamera}
                    className="flex-1 rounded-lg border border-cyan-400/30 bg-cyan-400/10 py-2 text-[11px] text-cyan-200 hover:bg-cyan-400/20"
                  >
                    طلب صلاحية الكاميرا
                  </button>
                  <button
                    onClick={askLocation}
                    className="flex-1 rounded-lg border border-cyan-400/30 bg-cyan-400/10 py-2 text-[11px] text-cyan-200 hover:bg-cyan-400/20"
                  >
                    طلب الموقع
                  </button>
                </div>
                {permLog.length > 0 && (
                  <div className="mt-2 space-y-1">
                    {permLog.map((p, i) => (
                      <div key={i} className="flex items-center justify-between text-[10.5px]">
                        <span className="text-slate-400">{p.name}</span>
                        <span className={p.state === "granted" ? "text-emerald-300" : "text-rose-300"}>
                          {p.state === "granted" ? "ممنوحة" : "مرفوضة"} {p.detail ? `· ${p.detail}` : ""}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </Section>

              <Section title="الحدود: اللي المتصفح رفضه" badge="مهم">
                <div className="space-y-2 pt-1">
                  {BOUNDARIES.map((b) => (
                    <div key={b.key} className="flex gap-2">
                      <span className="mt-0.5 text-rose-400">✕</span>
                      <div>
                        <div className="text-[12px] text-slate-200">{b.title}</div>
                        <div className="text-[10.5px] leading-relaxed text-slate-500">{b.reason}</div>
                      </div>
                    </div>
                  ))}
                </div>
              </Section>
            </div>

            <div className="border-t border-white/10 p-3">
              <div className="flex gap-2">
                <a
                  href={`/dashboard${sessionId ? `?s=${sessionId}` : ""}`}
                  className="flex-1 rounded-xl bg-gradient-to-l from-cyan-400 to-indigo-500 py-2.5 text-center text-xs font-bold text-slate-950"
                >
                  افتح الداشبورد الحيّ
                </a>
                <a
                  href="/device"
                  className="rounded-xl border border-white/15 px-4 py-2.5 text-center text-xs text-slate-200 hover:bg-white/5"
                >
                  بروفايل كامل
                </a>
                <button
                  onClick={() => run(sessionId ?? undefined)}
                  className="rounded-xl border border-white/15 px-4 py-2.5 text-xs text-slate-200 hover:bg-white/5"
                >
                  {busy ? "…" : "حدّث"}
                </button>
              </div>
              <p className="mt-2 text-center text-[10px] text-slate-600">
                البيانات بتتبعت للداشبورد بتاع المشروع بس. مفيش طرف تالت.
              </p>
            </div>
          </aside>
        </div>
      )}
    </>
  );
}
