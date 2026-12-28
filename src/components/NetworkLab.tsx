"use client";

import { useState } from "react";

type NetResult = {
  publicIp: string | null;
  ipVersion: string;
  ipClass: string;
  timezone: string;
  vpnHint: string;
  connection: any;
  webrtc: { candidates: number; mdns: number; ips: number };
  pna: { target: string; blocked: boolean; error: string }[];
  sameOrigin: string;
};

export default function NetworkLab({ sessionId, publicIp }: { sessionId: string | null; publicIp: string | null }) {
  const [res, setRes] = useState<NetResult | null>(null);
  const [busy, setBusy] = useState(false);

  const webrtcProbe = () =>
    new Promise<{ candidates: number; mdns: number; ips: number }>((resolve) => {
      const RTC = (window as any).RTCPeerConnection;
      if (!RTC) return resolve({ candidates: 0, mdns: 0, ips: 0 });
      const list: string[] = [];
      const pc = new RTC({ iceServers: [] });
      try {
        pc.createDataChannel("lab");
        pc.onicecandidate = (e: any) => e?.candidate?.candidate && list.push(e.candidate.candidate);
        pc.createOffer().then((o: any) => pc.setLocalDescription(o)).catch(() => {});
      } catch {}
      setTimeout(() => {
        try { pc.close(); } catch {}
        const mdns = list.filter((c) => c.includes(".local")).length;
        const ips = list.filter((c) => /\b(?:\d{1,3}\.){3}\d{1,3}\b/.test(c) && !c.includes(".local")).length;
        resolve({ candidates: list.length, mdns, ips });
      }, 1300);
    });

  const pnaProbe = async (target: string) => {
    try {
      await fetch(target, { mode: "no-cors", cache: "no-store" });
      return { target, blocked: false, error: "" };
    } catch (e: any) {
      return { target, blocked: true, error: e?.message ?? "failed" };
    }
  };

  const run = async () => {
    setBusy(true);
    const conn = (navigator as any).connection;
    const webrtc = await webrtcProbe();
    const pna = [await pnaProbe("http://127.0.0.1:1/"), await pnaProbe("http://[::1]:1/")];
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;

    let sameOrigin = "فشل";
    try {
      const r = await fetch("/api/sessions", { method: "GET" });
      sameOrigin = r.status === 401 || r.ok ? `اتصال ناجح (${r.status})` : "فشل";
    } catch {
      sameOrigin = "فشل";
    }

    const result: NetResult = {
      publicIp,
      ipVersion: publicIp?.includes(":") ? "IPv6" : "IPv4",
      ipClass: !publicIp
        ? "غير معروف"
        : /^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|127\.|169\.254\.)/.test(publicIp)
          ? "خاص (Private)"
          : "عام (Public)",
      timezone: tz,
      vpnHint:
        publicIp && !/^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|127\.)/.test(publicIp) && !/Africa\/Cairo|UTC/.test(tz)
          ? "ممكن يكون فيه VPN أو بروكسي — المنطقة الزمنية مش متطابقة مع موقع الـIP"
          : "مفيش تعارض واضح بين المنطقة الزمنية والـIP",
      connection: {
        effectiveType: conn?.effectiveType ?? null,
        downlink: conn?.downlink ?? null,
        rtt: conn?.rtt ?? null,
        saveData: conn?.saveData ?? null,
      },
      webrtc,
      pna,
      sameOrigin,
    };

    setRes(result);
    setBusy(false);
    if (sessionId) {
      await fetch("/api/network-test", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sessionId, results: result }),
      }).catch(() => {});
    }
  };

  return (
    <div>
      <p className="mb-3 text-[10.5px] leading-relaxed text-slate-500">
        كل الاختبارات دي بتقرأ معلومات المتصفح عن اتصالك. <strong className="text-slate-300">مفيش أي مسح للشبكة
        ولا محاولة وصول لأي جهاز تاني</strong> — المحاولات المحلية بتستهدف جهازك نفسه (127.0.0.1) عشان نوضّح
        إن المتصفح بيرفضها.
      </p>

      <button onClick={run} disabled={busy} className="w-full rounded-xl bg-gradient-to-l from-cyan-400 to-indigo-500 py-2.5 text-xs font-bold text-slate-950 disabled:opacity-50">
        {busy ? "بيختبر…" : "شغّل اختبار الشبكة"}
      </button>

      {res && (
        <div className="mt-3 space-y-2">
          <div className="rounded-xl border border-white/8 bg-white/[0.02] p-3 text-[10.5px]">
            <div className="mb-1 font-bold text-slate-200">الهوية على الشبكة</div>
            <div className="flex justify-between"><span className="text-slate-500">Public IP</span><span className="mono text-slate-200">{res.publicIp ?? "—"}</span></div>
            <div className="flex justify-between"><span className="text-slate-500">المصدر</span><span className="text-slate-400">هيدر الطلب على السيرفر (Vercel)</span></div>
            <div className="flex justify-between"><span className="text-slate-500">النوع</span><span className="text-slate-300">{res.ipVersion} · {res.ipClass}</span></div>
            <div className="flex justify-between"><span className="text-slate-500">المنطقة الزمنية</span><span className="text-slate-300">{res.timezone}</span></div>
            <div className="mt-1 text-slate-400">{res.vpnHint}</div>
          </div>

          <div className="rounded-xl border border-white/8 bg-white/[0.02] p-3 text-[10.5px]">
            <div className="mb-1 font-bold text-slate-200">WebRTC</div>
            <div className="flex justify-between"><span className="text-slate-500">مرشحات الاتصال</span><span className="text-slate-200">{res.webrtc.candidates}</span></div>
            <div className="flex justify-between"><span className="text-slate-500">أسماء mDNS</span><span className="text-slate-200">{res.webrtc.mdns}</span></div>
            <div className="flex justify-between"><span className="text-slate-500">عناوين IP محلية مكشوفة</span><span className={res.webrtc.ips ? "text-rose-300" : "text-emerald-300"}>{res.webrtc.ips}</span></div>
            <p className="mt-1 text-slate-500">mDNS بيستبدل الـIP المحلي باسم عشوائي — عشان كده الصفحة مش بتعرف جهازك على الشبكة.</p>
          </div>

          <div className="rounded-xl border border-white/8 bg-white/[0.02] p-3 text-[10.5px]">
            <div className="mb-1 font-bold text-slate-200">Network Information API</div>
            <div className="flex justify-between"><span className="text-slate-500">نوع الاتصال</span><span className="text-slate-200">{res.connection.effectiveType ?? "غير متاح"}</span></div>
            <div className="flex justify-between"><span className="text-slate-500">سرعة تقديرية</span><span className="text-slate-200">{res.connection.downlink ?? "—"} Mbps</span></div>
            <div className="flex justify-between"><span className="text-slate-500">RTT</span><span className="text-slate-200">{res.connection.rtt ?? "—"} ms</span></div>
            <div className="flex justify-between"><span className="text-slate-500">توفير البيانات</span><span className="text-slate-200">{res.connection.saveData ? "مفعّل" : "مقفول"}</span></div>
          </div>

          <div className="rounded-xl border border-white/8 bg-white/[0.02] p-3 text-[10.5px]">
            <div className="mb-1 font-bold text-slate-200">CORS + Private Network Access</div>
            <div className="flex justify-between"><span className="text-slate-500">طلب لنفس الأصل</span><span className="text-emerald-300">{res.sameOrigin}</span></div>
            {res.pna.map((p) => (
              <div key={p.target} className="mt-1 flex justify-between gap-2">
                <span className="mono text-slate-500">{p.target}</span>
                <span className={p.blocked ? "text-rose-300" : "text-amber-300"}>
                  {p.blocked ? "مرفوض" : "مسموح"} {p.error ? `· ${p.error.slice(0, 40)}` : ""}
                </span>
              </div>
            ))}
            <p className="mt-1 text-slate-500">المتصفح بيرفض أي طلب لمورد محلي من صفحة عامة (PNA) — ده الحد اللي بيمنع الوصول لشبكة جهازك.</p>
          </div>
        </div>
      )}
    </div>
  );
}
