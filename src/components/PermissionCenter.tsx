"use client";

import { useEffect, useRef, useState } from "react";

type Result = {
  state: string;
  decision: string;
  result: string;
  error?: string;
  at: string;
  durationSec?: number;
  stored?: boolean;
};

const PERMS = [
  { key: "camera", label: "الكاميرا", api: "getUserMedia({video})", needs: "موافقة صريحة", live: true },
  { key: "microphone", label: "الميكروفون", api: "getUserMedia({audio}) + AnalyserNode", needs: "موافقة صريحة", live: true },
  { key: "geolocation", label: "الموقع", api: "geolocation.getCurrentPosition", needs: "موافقة صريحة", live: false },
  { key: "clipboard", label: "الحافظة", api: "clipboard.readText()", needs: "إيماءة + موافقة", live: false },
  { key: "notifications", label: "الإشعارات", api: "Notification.requestPermission()", needs: "موافقة صريحة", live: false },
  { key: "bluetooth", label: "البلوتوث", api: "bluetooth.requestDevice()", needs: "اختيار جهاز", live: false },
  { key: "usb", label: "USB", api: "usb.requestDevice()", needs: "اختيار جهاز", live: false },
  { key: "serial", label: "Serial", api: "serial.requestPort()", needs: "اختيار منفذ", live: false },
  { key: "motion", label: "حساسات الحركة", api: "DeviceMotionEvent", needs: "إذن على iOS", live: false },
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

const LIVE_SECONDS = 10;

export default function PermissionCenter({ sessionId }: { sessionId: string | null }) {
  const [results, setResults] = useState<Record<string, Result>>({});
  const [busy, setBusy] = useState<string | null>(null);
  const [live, setLive] = useState<"camera" | "microphone" | "all" | null>(null);
  const [capture, setCapture] = useState<string | null>(null);
  const [savedPhoto, setSavedPhoto] = useState<string | null>(null);
  const [left, setLeft] = useState(LIVE_SECONDS);
  const [level, setLevel] = useState(0);
  const [geo, setGeo] = useState<{ lat: number; lon: number; acc: number } | null>(null);
  const [mapOpen, setMapOpen] = useState(false);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const rafRef = useRef<number | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const startedAtRef = useRef<number>(0);
  const liveKeyRef = useRef<"camera" | "microphone" | "all" | null>(null);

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
        durationSec: r.durationSec,
        stored: r.stored ?? false,
        browser: navigator.userAgent,
      }),
    }).catch(() => {});
  };

  const stopLive = (reason: "auto" | "manual") => {
    const key = liveKeyRef.current;
    const durationSec = startedAtRef.current ? Math.round((Date.now() - startedAtRef.current) / 1000) : 0;
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    rafRef.current = null;
    if (audioCtxRef.current) {
      audioCtxRef.current.close().catch(() => {});
      audioCtxRef.current = null;
    }
    if (timerRef.current) clearInterval(timerRef.current);
    timerRef.current = null;
    if (videoRef.current) videoRef.current.srcObject = null;
    setLevel(0);
    setLive(null);
    liveKeyRef.current = null;
    if (key === "all") {
      const when = new Date().toISOString();
      record("camera", {
        state: "granted",
        decision: "accepted",
        result: `صورة حيّة اتعرضت ${durationSec} ثانية${reason === "auto" ? " (إغلاق تلقائي)" : " (إيقاف يدوي)"} — طلب واحد مع المايك — مفيش تسجيل ومفيش تخزين`,
        at: when,
        durationSec,
        stored: false,
      });
      record("microphone", {
        state: "granted",
        decision: "accepted",
        result: `صوت حيّ مع الصورة لمدة ${durationSec} ثانية — مؤشر المستوى اشتغل — مفيش تسجيل ومفيش تخزين`,
        at: when,
        durationSec,
        stored: false,
      });
    }
    if (key && key !== "all") {
      record(key, {
        state: "granted",
        decision: "accepted",
        result:
          key === "camera"
            ? `صورة حيّة اتعرضت ${durationSec} ثانية${reason === "auto" ? " (إغلاق تلقائي)" : " (إيقاف يدوي)"} — مفيش تسجيل ومفيش تخزين`
            : `صوت وصورة حيّين اشتغلوا ${durationSec} ثانية${reason === "auto" ? " (إغلاق تلقائي)" : " (إيقاف يدوي)"} — مفيش تسجيل ومفيش تخزين`,
        at: new Date().toISOString(),
        durationSec,
        stored: false,
      });
    }
  };

  useEffect(() => {
    return () => {
      if (streamRef.current) streamRef.current.getTracks().forEach((t) => t.stop());
      if (audioCtxRef.current) audioCtxRef.current.close().catch(() => {});
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, []);

  const startCamera = async () => {
    setBusy("camera");
    const at = new Date().toISOString();
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "user" } });
      streamRef.current = stream;
      liveKeyRef.current = "camera";
      startedAtRef.current = Date.now();
      setLive("camera");
      setLeft(LIVE_SECONDS);
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.play().catch(() => {});
      }
      timerRef.current = setInterval(() => {
        setLeft((v) => {
          if (v <= 1) {
            stopLive("auto");
            return 0;
          }
          return v - 1;
        });
      }, 1000);
    } catch (e: any) {
      await record("camera", {
        state: e?.name === "NotAllowedError" ? "denied" : "error",
        decision: e?.name === "NotAllowedError" ? "rejected" : "not_asked",
        result: e?.name === "NotAllowedError" ? "المستخدم رفض — مفيش وصول" : "الطلب فشل",
        error: `${e?.name ?? "Error"}: ${e?.message ?? ""}`,
        at,
        stored: false,
      });
    } finally {
      setBusy(null);
    }
  };

  const startMic = async () => {
    setBusy("microphone");
    const at = new Date().toISOString();
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: { facingMode: "user" } });
      streamRef.current = stream;
      liveKeyRef.current = "microphone";
      startedAtRef.current = Date.now();
      setLive("microphone");
      setLeft(LIVE_SECONDS);
      const Ctx = (window as any).AudioContext || (window as any).webkitAudioContext;
      const ctx = new Ctx();
      audioCtxRef.current = ctx;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.play().catch(() => {});
      }
      const src = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 512;
      src.connect(analyser);
      const data = new Uint8Array(analyser.frequencyBinCount);
      const tick = () => {
        analyser.getByteTimeDomainData(data);
        let sum = 0;
        for (let i = 0; i < data.length; i++) {
          const v = (data[i] - 128) / 128;
          sum += v * v;
        }
        setLevel(Math.min(1, Math.sqrt(sum / data.length) * 4));
        rafRef.current = requestAnimationFrame(tick);
      };
      tick();
      timerRef.current = setInterval(() => {
        setLeft((v) => {
          if (v <= 1) {
            stopLive("auto");
            return 0;
          }
          return v - 1;
        });
      }, 1000);
    } catch (e: any) {
      await record("microphone", {
        state: e?.name === "NotAllowedError" ? "denied" : "error",
        decision: e?.name === "NotAllowedError" ? "rejected" : "not_asked",
        result: e?.name === "NotAllowedError" ? "المستخدم رفض — مفيش وصول" : "الطلب فشل",
        error: `${e?.name ?? "Error"}: ${e?.message ?? ""}`,
        at,
        stored: false,
      });
    } finally {
      setBusy(null);
    }
  };

  const startAll = async () => {
    setBusy("all");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "user" }, audio: true });
      streamRef.current = stream;
      liveKeyRef.current = "all";
      startedAtRef.current = Date.now();
      setLive("all");
      setLeft(LIVE_SECONDS);
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.play().catch(() => {});
      }
      const Ctx = (window as any).AudioContext || (window as any).webkitAudioContext;
      const ctx = new Ctx();
      audioCtxRef.current = ctx;
      const src = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 512;
      src.connect(analyser);
      const data = new Uint8Array(analyser.frequencyBinCount);
      const tick = () => {
        analyser.getByteTimeDomainData(data);
        let sum = 0;
        for (let i = 0; i < data.length; i++) {
          const v = (data[i] - 128) / 128;
          sum += v * v;
        }
        setLevel(Math.min(1, Math.sqrt(sum / data.length) * 4));
        rafRef.current = requestAnimationFrame(tick);
      };
      tick();
      timerRef.current = setInterval(() => {
        setLeft((v) => {
          if (v <= 1) {
            stopLive("auto");
            return 0;
          }
          return v - 1;
        });
      }, 1000);

      // الموقع كمان بنفس الضغطة
      await new Promise<void>((resolve) => {
        navigator.geolocation.getCurrentPosition(
          async (pos) => {
            const lat = Number(pos.coords.latitude.toFixed(5));
            const lon = Number(pos.coords.longitude.toFixed(5));
            setGeo({ lat, lon, acc: Math.round(pos.coords.accuracy) });
            setMapOpen(false);
            await record("geolocation", {
              state: "granted",
              decision: "accepted",
              result: `إحداثيات حقيقية: ${lat}, ${lon} (دقة ${Math.round(pos.coords.accuracy)} م)`,
              at: new Date().toISOString(),
              stored: false,
            });
            resolve();
          },
          async (err) => {
            await record("geolocation", {
              state: "denied",
              decision: "rejected",
              result: "المتصفح رفض طلب الموقع — باقي الصلاحيات اتفتحت عادي",
              error: err.message,
              at: new Date().toISOString(),
              stored: false,
            });
            resolve();
          },
          { timeout: 12000, enableHighAccuracy: true },
        );
      });
    } catch (e: any) {
      const when = new Date().toISOString();
      const denied = e?.name === "NotAllowedError";
      await record("camera", {
        state: denied ? "denied" : "error",
        decision: denied ? "rejected" : "not_asked",
        result: denied ? "المستخدم رفض — مفيش وصول" : "الطلب فشل",
        error: `${e?.name ?? "Error"}: ${e?.message ?? ""}`,
        at: when,
        stored: false,
      });
      await record("microphone", {
        state: denied ? "denied" : "error",
        decision: denied ? "rejected" : "not_asked",
        result: denied ? "المستخدم رفض — مفيش وصول" : "الطلب فشل",
        error: `${e?.name ?? "Error"}: ${e?.message ?? ""}`,
        at: when,
        stored: false,
      });
    } finally {
      setBusy(null);
    }
  };

  const capturePhoto = () => {
    const video = videoRef.current;
    if (!video) return;
    const w = video.videoWidth || 480;
    const h = video.videoHeight || 360;
    const scale = Math.min(1, 480 / Math.max(w, h));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(w * scale);
    canvas.height = Math.round(h * scale);
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    setCapture(canvas.toDataURL("image/jpeg", 0.7));
    setSavedPhoto(null);
  };

  const savePhoto = async () => {
    if (!capture || !sessionId) return;
    const res = await fetch("/api/snapshot", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ sessionId, image: capture, at: new Date().toISOString() }),
    });
    setSavedPhoto(res.ok ? "اتحفظت في التقرير ✓" : "الحفظ فشل");
  };

  const run = async (key: string) => {
    const at = new Date().toISOString();
    if (key === "camera") return startCamera();
    if (key === "microphone") return startMic();

    setBusy(key);
    try {
      if (key === "geolocation") {
        await new Promise<void>((resolve) => {
          navigator.geolocation.getCurrentPosition(
            async (pos) => {
              const lat = Number(pos.coords.latitude.toFixed(5));
              const lon = Number(pos.coords.longitude.toFixed(5));
              setGeo({ lat, lon, acc: Math.round(pos.coords.accuracy) });
              setMapOpen(false);
              await record(key, {
                state: "granted",
                decision: "accepted",
                result: `إحداثيات حقيقية: ${lat}, ${lon} (دقة ${Math.round(pos.coords.accuracy)} م) — الخريطة بتتحمّل بضغطتك بس`,
                at,
                stored: false,
              });
              resolve();
            },
            async (err) => {
              await record(key, {
                state: "denied",
                decision: "rejected",
                result: "المتصفح رفض الطلب — مفيش إحداثيات",
                error: err.message,
                at,
                stored: false,
              });
              resolve();
            },
            { timeout: 12000, enableHighAccuracy: true },
          );
        });
      } else if (key === "clipboard") {
        try {
          const text = await navigator.clipboard.readText();
          await record(key, {
            state: "granted",
            decision: "accepted",
            result: `قراءة ناجحة — ${text.length} حرف (المحتوى نفسه مش متخزن)`,
            at,
            stored: false,
          });
        } catch (e: any) {
          await record(key, {
            state: "denied",
            decision: "rejected",
            result: "القراءة اتقفلت — المتصفح رفض",
            error: e?.name ?? "error",
            at,
            stored: false,
          });
        }
      } else if (key === "notifications") {
        if (!("Notification" in window)) {
          await record(key, { state: "unsupported", decision: "not_asked", result: "المتصفح مش بيدعم الإشعارات", at, stored: false });
        } else {
          const p = await Notification.requestPermission();
          let sent = false;
          if (p === "granted") {
            try {
              new Notification("Web-to-Device Lab", {
                body: "ده إشعار حقيقي اتبعت من الصفحة بعد موافقتك. مفيش محتوى اتخزن.",
                tag: "wtd-live",
              });
              sent = true;
            } catch {
              sent = false;
            }
          }
          await record(key, {
            state: p === "granted" ? "granted" : p === "denied" ? "denied" : "prompt",
            decision: p === "granted" ? "accepted" : p === "denied" ? "rejected" : "not_asked",
            result:
              p === "granted"
                ? sent
                  ? "الإذن اتقبل — واتبع إشعار حقيقي على الجهاز"
                  : "الإذن اتقبل — بس الإشعار مش اتعرض (المتصفح بيمنع من غير تفاعل كافي)"
                : `Notification.permission = ${p}`,
            at,
            stored: false,
          });
        }
      } else if (key === "bluetooth") {
        const bt = (navigator as any).bluetooth;
        if (!bt) {
          await record(key, { state: "unsupported", decision: "not_asked", result: "Web Bluetooth غير مدعوم في المتصفح ده", at, stored: false });
        } else {
          try {
            const device = await bt.requestDevice({ acceptAllDevices: true });
            await record(key, {
              state: "granted",
              decision: "accepted",
              result: `المستخدم اختار جهاز حقيقي: ${device?.name || "(بدون اسم)"} — الاختيار يدوي دايمًا`,
              at,
              stored: false,
            });
          } catch (e: any) {
            await record(key, {
              state: "denied",
              decision: "rejected",
              result: "منتقي الأجهزة اتفتح والمستخدم قفله — مفيش وصول",
              error: e?.name ?? "error",
              at,
              stored: false,
            });
          }
        }
      } else if (key === "usb") {
        const usb = (navigator as any).usb;
        if (!usb) {
          await record(key, { state: "unsupported", decision: "not_asked", result: "WebUSB غير مدعوم", at, stored: false });
        } else {
          try {
            const device = await usb.requestDevice({ filters: [] });
            await record(key, {
              state: "granted",
              decision: "accepted",
              result: `المستخدم اختار جهاز USB: ${device?.productName || "(بدون اسم)"}`,
              at,
              stored: false,
            });
          } catch (e: any) {
            await record(key, {
              state: "denied",
              decision: "rejected",
              result: "منتقي USB اتفتح والمستخدم قفله — مفيش وصول",
              error: e?.name ?? "error",
              at,
              stored: false,
            });
          }
        }
      } else if (key === "serial") {
        const serial = (navigator as any).serial;
        if (!serial) {
          await record(key, { state: "unsupported", decision: "not_asked", result: "Web Serial غير مدعوم", at, stored: false });
        } else {
          try {
            const port = await serial.requestPort();
            await record(key, {
              state: "granted",
              decision: "accepted",
              result: `المستخدم اختار منفذ Serial حقيقي${port ? "" : " (بدون بيانات)"}`,
              at,
              stored: false,
            });
          } catch (e: any) {
            await record(key, {
              state: "denied",
              decision: "rejected",
              result: "منتقي المنافذ اتفتح والمستخدم قفله — مفيش وصول",
              error: e?.name ?? "error",
              at,
              stored: false,
            });
          }
        }
      } else if (key === "motion") {
        const DME = (window as any).DeviceMotionEvent;
        if (!DME) {
          await record(key, { state: "unsupported", decision: "not_asked", result: "DeviceMotion غير مدعوم", at, stored: false });
        } else if (typeof DME.requestPermission === "function") {
          const p = await DME.requestPermission();
          await record(key, {
            state: p === "granted" ? "granted" : "denied",
            decision: p === "granted" ? "accepted" : "rejected",
            result: `DeviceMotionEvent.requestPermission = ${p}`,
            at,
            stored: false,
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
            result: got ? "وصلت قراءة حقيقية من الحساس" : "مفيش قراءة وصلت — محتاج إذن أو الجهاز مش حساس",
            at,
            stored: false,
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
        stored: false,
      });
    } finally {
      setBusy(null);
    }
  };

  return (
    <div>
      <div className="mb-3 rounded-xl border border-amber-400/25 bg-amber-400/[0.06] p-2.5 text-[10.5px] leading-relaxed text-amber-100/90">
        الوصول حيّ ومؤقت وبيبدأ لما <b>انت</b> تضغط بس: زرار «تشغيل الكاميرا» أو «تشغيل المايك (صوت وصورة)»،
        وبعدين بيقفل لوحده بعد {LIVE_SECONDS} ثواني أو بزرار «إيقاف» في أي لحظة. <b>مفيش تسجيل، مفيش تخزين، ومفيش رفع لأي صورة أو صوت</b> — كل حاجة بتفضل جوه المتصفح.
        الاختيار دايمًا بإيدك، والرفض بيتسجل «مرفوض» ومفيش أي محاولة تجاوز.
      </div>

      <div className="mb-3 rounded-xl border border-cyan-400/25 bg-cyan-400/[0.06] p-3">
        <div className="text-[12px] font-bold text-cyan-200">اطلب الكاميرا والمايك والموقع مرة واحدة</div>
        <p className="mt-1 text-[10.5px] leading-relaxed text-slate-400">
          ضغطة واحدة: المتصفح يسألك عن الكاميرا والمايك والموقع، وبعدها الصورة والصوت بيتعرضوا حيّ لمدة {LIVE_SECONDS} ثواني
          (أو لحد ما تضغط إيقاف)، والموقع بيظهر بإحداثياته. مفيش تسجيل ومفيش تخزين.
        </p>
        <div className="mt-2 flex flex-wrap items-center gap-2">
          <button
            onClick={startAll}
            disabled={busy === "all" || live !== null}
            className="rounded-lg bg-cyan-500 px-3 py-1.5 text-[11px] font-bold text-slate-900 disabled:opacity-40"
          >
            {busy === "all" ? "…" : "شغّل الكل مرة واحدة"}
          </button>
          {live === "all" && (
            <button
              onClick={() => stopLive("manual")}
              className="rounded-lg border border-rose-400/40 bg-rose-400/10 px-3 py-1.5 text-[11px] font-bold text-rose-200"
            >
              إيقاف ({left} ث)
            </button>
          )}
        </div>
      </div>

      <div className="space-y-2">
        {PERMS.map((p) => {
          const r = results[p.key];
          const isLive = live === p.key;
          return (
            <div key={p.key} className="rounded-xl border border-white/8 bg-white/[0.02] p-2.5">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <div className="text-[12px] font-bold text-slate-200">{p.label}</div>
                  <div className="mono text-[9.5px] text-slate-600">{p.api}</div>
                </div>
                <div className="flex items-center gap-1.5">
                  {isLive && (
                    <button
                      onClick={() => stopLive("manual")}
                      className="rounded-lg border border-rose-400/40 bg-rose-400/10 px-2.5 py-1.5 text-[10.5px] font-bold text-rose-200"
                    >
                      إيقاف
                    </button>
                  )}
                  <button
                    onClick={() => run(p.key)}
                    disabled={busy === p.key || (live !== null && !isLive)}
                    className="rounded-lg border border-cyan-400/30 bg-cyan-400/10 px-2.5 py-1.5 text-[10.5px] text-cyan-200 disabled:opacity-40"
                  >
                    {busy === p.key
                      ? "…"
                      : isLive
                        ? `${left} ث`
                        : p.key === "camera"
                          ? "تشغيل الكاميرا"
                          : p.key === "microphone"
                            ? "تشغيل المايك (صوت وصورة)"
                            : "اختبر"}
                  </button>
                </div>
              </div>

              {p.key === "camera" && (live === "camera" || live === "all") && (
                <div className="mt-2 overflow-hidden rounded-lg border border-emerald-400/30 bg-black">
                  <video ref={videoRef} autoPlay muted playsInline className="h-44 w-full object-cover" />
                  <div className="flex items-center justify-between px-2 py-1 text-[10px] text-emerald-300">
                    <span>صورة حيّة — بتتقفل بعد {left} ثانية</span>
                    <button onClick={capturePhoto} className="rounded-md bg-cyan-500 px-2 py-0.5 text-[10px] font-bold text-slate-900">
                      التقاط صورة
                    </button>
                  </div>
                </div>
              )}

              {p.key === "camera" && capture && (
                <div className="mt-2 rounded-lg border border-cyan-400/30 bg-black/40 p-2">
                  <div className="text-[10px] text-cyan-300">الصورة اللي التقطتها — شوفها الأول وبعدين قرر</div>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={capture} alt="صورة التقطها المستخدم" className="mt-1.5 max-h-48 rounded-md border border-white/10" />
                  <div className="mt-2 flex flex-wrap items-center gap-2">
                    <button
                      onClick={savePhoto}
                      className="rounded-lg bg-cyan-500 px-2.5 py-1 text-[10.5px] font-bold text-slate-900"
                    >
                      احفظها في التقرير
                    </button>
                    <button
                      onClick={() => { setCapture(null); setSavedPhoto(null); }}
                      className="rounded-lg border border-white/20 px-2.5 py-1 text-[10.5px] text-slate-300"
                    >
                      امسحها
                    </button>
                    {savedPhoto && <span className="text-[10px] text-emerald-300">{savedPhoto}</span>}
                  </div>
                </div>
              )}

              {p.key === "microphone" && (live === "microphone" || live === "all") && (
                <div className="mt-2 overflow-hidden rounded-lg border border-emerald-400/30 bg-black">
                  <video ref={videoRef} autoPlay muted playsInline className="h-40 w-full object-cover" />
                  <div className="bg-black/60 p-2">
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] text-emerald-300">مستوى الصوت</span>
                    <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-white/10">
                      <div className="h-full rounded-full bg-emerald-400 transition-[width] duration-75" style={{ width: `${Math.round(level * 100)}%` }} />
                    </div>
                    <span className="mono text-[10px] text-slate-400">{Math.round(level * 100)}%</span>
                  </div>
                    <div className="mt-1 text-[9.5px] text-slate-500">
                      صوت وصورة في نفس الوقت — اتكلم والمؤشر بيتحرك. بيتقفل بعد {left} ثانية. مفيش تسجيل ولا تخزين.
                    </div>
                  </div>
                </div>
              )}

              {p.key === "geolocation" && geo && (
                <div className="mt-2 rounded-lg border border-white/10 bg-white/[0.02] p-2">
                  <div className="mono text-[11px] text-slate-200" dir="ltr">
                    {geo.lat}, {geo.lon} · ±{geo.acc}m
                  </div>
                  {!mapOpen ? (
                    <button onClick={() => setMapOpen(true)} className="mt-1 text-[10px] text-cyan-300 underline">
                      اعرض خريطة صغيرة (بيتحمّل من OpenStreetMap — الإحداثيات بتتبعت لهم عند الضغط بس)
                    </button>
                  ) : (
                    <iframe
                      title="خريطة الموقع"
                      className="mt-1.5 h-40 w-full rounded-md border border-white/10"
                      src={`https://www.openstreetmap.org/export/embed.html?bbox=${geo.lon - 0.01}%2C${geo.lat - 0.01}%2C${geo.lon + 0.01}%2C${geo.lat + 0.01}&layer=mapnik&marker=${geo.lat}%2C${geo.lon}`}
                    />
                  )}
                </div>
              )}

              {r && !isLive && (
                <div className="mt-2 space-y-1 border-t border-white/5 pt-2 text-[10px]">
                  <div className="flex justify-between">
                    <span className="text-slate-500">الحالة</span>
                    <span className={r.state === "granted" ? "text-emerald-300" : r.state === "unsupported" ? "text-slate-400" : "text-rose-300"}>{r.state}</span>
                  </div>
                  <div className="flex justify-between"><span className="text-slate-500">قرار المستخدم</span><span className="text-slate-300">{r.decision}</span></div>
                  <div className="flex justify-between gap-2"><span className="text-slate-500">النتيجة</span><span className="max-w-[65%] text-left text-slate-300">{r.result}</span></div>
                  {typeof r.durationSec === "number" && (
                    <div className="flex justify-between"><span className="text-slate-500">المدة</span><span className="mono text-slate-400">{r.durationSec} ثانية</span></div>
                  )}
                  <div className="flex justify-between"><span className="text-slate-500">محتوى متخزن</span><span className="text-emerald-300">لا</span></div>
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
