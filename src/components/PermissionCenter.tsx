"use client";

import { useState } from "react";

type Result = {
  state: string;
  decision: string;
  result: string;
  error?: string;
  at: string;
};

const PERMS = [
  { key: "camera", label: "الكاميرا", api: "getUserMedia({video})", needs: "موافقة صريحة" },
  { key: "microphone", label: "الميكروفون", api: "getUserMedia({audio})", needs: "موافقة صريحة" },
  { key: "geolocation", label: "الموقع", api: "geolocation.getCurrentPosition", needs: "موافقة صريحة" },
  { key: "clipboard", label: "الحافظة", api: "clipboard.readText()", needs: "إيماءة + موافقة" },
  { key: "notifications", label: "الإشعارات", api: "Notification.requestPermission()", needs: "موافقة صريحة" },
  { key: "bluetooth", label: "البلوتوث", api: "bluetooth.getAvailability()", needs: "اختيار جهاز" },
  { key: "usb", label: "USB", api: "usb.getDevices()", needs: "اختيار جهاز" },
  { key: "serial", label: "Serial", api: "serial.getPorts()", needs: "اختيار منفذ" },
  { key: "motion", label: "حساسات الحركة", api: "DeviceMotionEvent", needs: "إذن على iOS" },
];

const PROTECTION: Record<string, string> = {
  camera: "موافقة لكل موقع + مؤشر استخدام + HTTPS",
  microphone: "موافقة لكل موقع + مؤشر استخدام + HTTPS",
  geolocation: "موافقة + HTTPS + سؤال متكرر",
  clipboard: "إيماءة مستخدم + موافقة",
  notifications: "موافقة + إمكانية السحب",
  bluetooth: "اختيار يدوي + HTTPS + إذن لكل جهاز",
  usb: "اختيار يدوي + HTTPS",
  serial: "اختيار يدوي + HTTPS",
  motion: "إذن على iOS + HTTPS",
};

export default function PermissionCenter({ sessionId }: { sessionId: string | null }) {
  const [results, setResults] = useState<Record<string, Result>>({});
  const [busy, setBusy] = useState<string | null>(null);

  const record = async (key: string, r: Result) => {
    setResults((prev) => ({ ...prev, [key]: r }));
    if (!sessionId) return;
    await fetch("/api/permission", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        sessionId,
        name: key,
        state: r.state,
        decision: r.decision,
        result: r.result,
        error: r.error,
        at: r.at,
        browser: navigator.userAgent,
      }),
    }).catch(() => {});
  };

  const run = async (key: string) => {
    setBusy(key);
    const at = new Date().toISOString();
    try {
      if (key === "camera" || key === "microphone") {
        const constraints = key === "camera" ? { video: true } : { audio: true };
        const stream = await navigator.mediaDevices.getUserMedia(constraints);
        const tracks = key === "camera" ? stream.getVideoTracks() : stream.getAudioTracks();
        const label = tracks[0]?.label || "بدون اسم";
        stream.getTracks().forEach((t) => t.stop());
        await record(key, { state: "granted", decision: "accepted", result: `اتفتحت — ${label} (اتقفلت فورًا)`, at });
      } else if (key === "geolocation") {
        await new Promise<void>((resolve) => {
          navigator.geolocation.getCurrentPosition(
            async (pos) => {
              await record(key, {
                state: "granted",
                decision: "accepted",
                result: `تم تحديد الموقع بدقة ${Math.round(pos.coords.accuracy)} متر (الإحداثيات مش متخزنة)`,
                at,
              });
              resolve();
            },
            async (err) => {
              await record(key, { state: "denied", decision: "rejected", result: "المتصفح رفض الطلب", error: err.message, at });
              resolve();
            },
            { timeout: 12000 }
          );
        });
      } else if (key === "clipboard") {
        try {
          const text = await navigator.clipboard.readText();
          await record(key, { state: "granted", decision: "accepted", result: `قراءة ناجحة — ${text.length} حرف (المحتوى مش متخزن)`, at });
        } catch (e: any) {
          await record(key, { state: "denied", decision: "rejected", result: "القراءة اتقفلت", error: e?.name ?? "error", at });
        }
      } else if (key === "notifications") {
        if (!("Notification" in window)) {
          await record(key, { state: "unsupported", decision: "not_asked", result: "المتصفح مش بيدعم الإشعارات", at });
        } else {
          const p = await Notification.requestPermission();
          await record(key, {
            state: p === "granted" ? "granted" : p === "denied" ? "denied" : "prompt",
            decision: p === "granted" ? "accepted" : p === "denied" ? "rejected" : "not_asked",
            result: `Notification.permission = ${p}`,
            at,
          });
        }
      } else if (key === "bluetooth") {
        const bt = (navigator as any).bluetooth;
        if (!bt) {
          await record(key, { state: "unsupported", decision: "not_asked", result: "Web Bluetooth غير مدعوم", at });
        } else {
          const available = bt.getAvailability ? await bt.getAvailability() : null;
          await record(key, {
            state: available === false ? "unsupported" : "prompt",
            decision: "not_asked",
            result: available === false ? "المتصفح بيقول مفيش بلوتوث متاح" : "المتصفح متاح — الاختيار لازم يكون يدوي (مفتحناش المنتقي)",
            at,
          });
        }
      } else if (key === "usb") {
        const usb = (navigator as any).usb;
        if (!usb) {
          await record(key, { state: "unsupported", decision: "not_asked", result: "WebUSB غير مدعوم", at });
        } else {
          const devices = await usb.getDevices();
          await record(key, {
            state: devices.length ? "granted" : "prompt",
            decision: devices.length ? "accepted" : "not_asked",
            result: devices.length ? `أجهزة مصرح بها: ${devices.length}` : "مفيش أجهزة مصرح بها — الاختيار يدوي",
            at,
          });
        }
      } else if (key === "serial") {
        const serial = (navigator as any).serial;
        if (!serial) {
          await record(key, { state: "unsupported", decision: "not_asked", result: "Web Serial غير مدعوم", at });
        } else {
          const ports = await serial.getPorts();
          await record(key, {
            state: ports.length ? "granted" : "prompt",
            decision: ports.length ? "accepted" : "not_asked",
            result: ports.length ? `منافذ مصرح بها: ${ports.length}` : "مفيش منافذ مصرح بها — الاختيار يدوي",
            at,
          });
        }
      } else if (key === "motion") {
        const DME = (window as any).DeviceMotionEvent;
        if (!DME) {
          await record(key, { state: "unsupported", decision: "not_asked", result: "DeviceMotion غير مدعوم", at });
        } else if (typeof DME.requestPermission === "function") {
          const p = await DME.requestPermission();
          await record(key, {
            state: p === "granted" ? "granted" : "denied",
            decision: p === "granted" ? "accepted" : "rejected",
            result: `DeviceMotionEvent.requestPermission = ${p}`,
            at,
          });
        } else {
          const got = await new Promise<boolean>((resolve) => {
            const handler = () => resolve(true);
            window.addEventListener("devicemotion", handler, { once: true });
            setTimeout(() => resolve(false), 1500);
          });
          await record(key, {
            state: got ? "granted" : "prompt",
            decision: got ? "accepted" : "not_asked",
            result: got ? "وصلت قراءة من الحساس" : "مفيش قراءة وصلت — محتاج إذن أو الجهاز مش حساس",
            at,
          });
        }
      }
    } catch (e: any) {
      await record(key, {
        state: e?.name === "NotAllowedError" ? "denied" : "error",
        decision: e?.name === "NotAllowedError" ? "rejected" : "not_asked",
        result: "الطلب فشل",
        error: `${e?.name ?? "Error"}: ${e?.message ?? ""}`,
        at,
      });
    } finally {
      setBusy(null);
    }
  };

  return (
    <div>
      <p className="mb-3 text-[10.5px] leading-relaxed text-slate-500">
        كل زرار بيفتح طلب الصلاحية الحقيقي. مفيش تجاوز: لو رفضت، النتيجة بتتسجل «مرفوضة» والسبب بيظهر.
        مستوى الحماية ده اللي المتصفح بيطبقه فعليًا.
      </p>
      <div className="space-y-2">
        {PERMS.map((p) => {
          const r = results[p.key];
          return (
            <div key={p.key} className="rounded-xl border border-white/8 bg-white/[0.02] p-2.5">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <div className="text-[12px] font-bold text-slate-200">{p.label}</div>
                  <div className="mono text-[9.5px] text-slate-600">{p.api}</div>
                </div>
                <button
                  onClick={() => run(p.key)}
                  disabled={busy === p.key}
                  className="rounded-lg border border-cyan-400/30 bg-cyan-400/10 px-2.5 py-1.5 text-[10.5px] text-cyan-200 disabled:opacity-50"
                >
                  {busy === p.key ? "…" : "اختبر"}
                </button>
              </div>
              {r && (
                <div className="mt-2 space-y-1 border-t border-white/5 pt-2 text-[10px]">
                  <div className="flex justify-between"><span className="text-slate-500">الحالة</span>
                    <span className={r.state === "granted" ? "text-emerald-300" : r.state === "unsupported" ? "text-slate-400" : "text-rose-300"}>{r.state}</span>
                  </div>
                  <div className="flex justify-between"><span className="text-slate-500">قرار المستخدم</span><span className="text-slate-300">{r.decision}</span></div>
                  <div className="flex justify-between gap-2"><span className="text-slate-500">النتيجة</span><span className="max-w-[65%] text-left text-slate-300">{r.result}</span></div>
                  <div className="flex justify-between"><span className="text-slate-500">الوقت</span><span className="mono text-slate-400">{new Date(r.at).toLocaleTimeString("ar-EG", { hour12: false })}</span></div>
                  <div className="flex justify-between gap-2"><span className="text-slate-500">مستوى الحماية</span><span className="max-w-[65%] text-left text-slate-400">{PROTECTION[p.key]}</span></div>
                  {r.error && <div className="text-rose-300/80">السبب: {r.error}</div>}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
