"use client";

import { useState } from "react";

type Row = [string, any];

function fmt(v: any): string {
  if (v === null || v === undefined || v === "") return "غير متاح";
  if (typeof v === "boolean") return v ? "نعم" : "لأ";
  if (Array.isArray(v)) return v.length ? v.join(" · ") : "—";
  if (typeof v === "object") return JSON.stringify(v);
  return String(v);
}

function Table({ rows }: { rows: Row[] }) {
  return (
    <div className="divide-y divide-white/5">
      {rows.map(([k, v], i) => (
        <div key={k + i} className="flex items-start justify-between gap-3 py-2">
          <span className="shrink-0 text-[11.5px] text-slate-400">{k}</span>
          <span className="mono max-w-[64%] break-words text-left text-[11px] text-slate-100">{fmt(v)}</span>
        </div>
      ))}
    </div>
  );
}

function tabsFor(fp: any) {
  const h = fp?.hardware ?? {};
  const s = fp?.screen ?? {};
  const c = fp?.core ?? {};
  const ua = fp?.uaData ?? {};
  const he = ua?.highEntropy ?? {};
  const inp = fp?.input ?? {};
  const au = fp?.audio ?? {};
  const net = fp?.network ?? {};
  const fonts = fp?.fonts ?? {};
  const caps = fp?.capabilities ?? {};
  const priv = fp?.permissions ?? {};

  return [
    {
      key: "hardware",
      label: "الهاردوير",
      rows: [
        ["أنوية المعالج", h.cores ?? c.hardwareConcurrency],
        ["الذاكرة التقديرية (GB)", h.deviceMemoryGB ?? c.deviceMemory],
        ["كارت الرسوميات", h.gpuRenderer],
        ["مصنّع الرسوميات", h.gpuVendor],
        ["إصدار WebGL", h.gpuVersion],
        ["أقصى حجم Texture", h.maxTextureSize],
        ["أقصى Renderbuffer", h.maxRenderbuffer],
        ["أقصى Viewport", h.maxViewport],
        ["عدد إضافات WebGL", h.webglExtensionsCount],
        ["إضافات WebGL", h.webglExtensions],
        ["WebGPU", h.webgpu?.available ? "متاح" : "غير متاح"],
        ["WebGPU Adapter", h.webgpu?.adapter ? `${h.webgpu.adapter.vendor} · ${h.webgpu.adapter.architecture} · ${h.webgpu.adapter.device}` : "—"],
      ] as Row[],
    },
    {
      key: "screen",
      label: "الشاشة",
      rows: [
        ["الدقة", `${s.width ?? "—"} × ${s.height ?? "—"}`],
        ["المساحة المتاحة", `${s.availWidth ?? "—"} × ${s.availHeight ?? "—"}`],
        ["كثافة البكسل (dpr)", s.dpr],
        ["عمق اللون", s.colorDepth],
        ["عمق البكسل", s.pixelDepth],
        ["الاتجاه", s.orientation],
        ["معدل التحديث (بالقياس)", s.refreshRate ? `${s.refreshRate} Hz` : "غير متاح"],
        ["مجال الألوان", s.colorGamut],
        ["HDR", s.hdr],
      ] as Row[],
    },
    {
      key: "system",
      label: "النظام",
      rows: [
        ["User-Agent", c.userAgent],
        ["المنصة", c.uaPlatform],
        ["نوع الجهاز (form factor)", fp?.formFactor],
        ["الموديل", he.model],
        ["إصدار النظام", he.platformVersion],
        ["المعمارية", he.architecture],
        ["bitness", he.bitness],
        ["wow64", he.wow64],
        ["موبايل", ua.mobile],
        ["الماركات", ua.brands?.map((b: any) => `${b.brand} ${b.version}`)],
        ["قائمة الإصدارات الكاملة", he.fullVersionList?.map((b: any) => `${b.brand} ${b.version}`)],
        ["اللغة", c.language],
        ["اللغات", c.languages],
        ["المنطقة الزمنية", c.timezone],
        ["فرق التوقيت (دقيقة)", c.timezoneOffset],
        ["Locale", c.locale],
        ["محرك الاختبار الآلي", c.webdriver],
        ["الوضع الداكن", c.darkMode],
        ["تقليل الحركة", c.reducedMotion],
      ] as Row[],
    },
    {
      key: "input",
      label: "الإدخال",
      rows: [
        ["نقاط اللمس", inp.maxTouchPoints],
        ["شاشة لمس", inp.touchScreen],
        ["pointer: fine", inp.pointerFine],
        ["pointer: coarse", inp.pointerCoarse],
        ["any-pointer: fine", inp.anyPointerFine],
        ["any-pointer: coarse", inp.anyPointerCoarse],
        ["hover", inp.hover],
        ["any-hover", inp.anyHover],
        ["خريطة الكيبورد", inp.keyboard?.available ? `${inp.keyboard.count} مفتاح` : "غير متاح"],
        ["أمثلة من الخريطة", inp.keyboard?.layout ? Object.entries(inp.keyboard.layout).slice(0, 12).map(([k, v]) => `${k}→${v}`) : "—"],
      ] as Row[],
    },
    {
      key: "audio",
      label: "الصوت",
      rows: [
        ["بصمة AudioContext", au.hash],
        ["معدل العينات", au.sampleRate],
        ["baseLatency", au.baseLatency],
        ["outputLatency", au.outputLatency],
        ["أقصى قنوات", au.maxChannelCount],
        ["عدد أصوات النظام", au.voices?.count],
        ["أصوات النظام", au.voices?.list],
      ] as Row[],
    },
    {
      key: "network",
      label: "الشبكة",
      rows: [
        ["نوع الشبكة", net.effectiveType],
        ["سرعة تقديرية (Mbps)", net.downlink],
        ["زمن الاستجابة (ms)", net.rtt],
        ["توفير البيانات", net.saveData],
        ["نوع الاتصال", net.type],
        ["WebRTC مدعوم", fp?.webrtc?.supported],
        ["مرشحات WebRTC", fp?.webrtc?.candidates?.length ?? 0],
        ["أسماء mDNS", fp?.webrtc?.mdnsCount ?? 0],
      ] as Row[],
    },
    {
      key: "fonts",
      label: "الخطوط",
      rows: [
        ["عدد الخطوط المتعرّف عليها", fonts.count],
        ["القائمة", fonts.list],
      ] as Row[],
    },
    {
      key: "capabilities",
      label: "القدرات",
      rows: [
        ["WebCodecs", Object.entries(caps.webcodecs ?? {}).filter(([, v]) => v).map(([k]) => k)],
        ["Codecs مدعومة", Object.entries(caps.codecs ?? {}).filter(([, v]) => v === true).map(([k]) => k)],
        ["MediaCapabilities", caps.mediaCapabilities?.available ? "متاح" : "غير متاح"],
        ["4K VP9", caps.mediaCapabilities?.results?.["video/webm; codecs=vp9 @3840"]],
        ["حصة التخزين (MB)", fp?.storage?.quotaMB],
        ["المستخدم (MB)", fp?.storage?.usageMB],
      ] as Row[],
    },
    {
      key: "privacy",
      label: "الخصوصية",
      rows: [
        ["Do Not Track", c.doNotTrack],
        ["الكوكيز مفعّلة", c.cookieEnabled],
        ["PDF viewer", c.pdfViewer],
        ...Object.entries(priv).map(([k, v]) => [k, v === "granted" ? "ممنوحة" : v === "denied" ? "مرفوضة" : v === "prompt" ? "بتسأل" : "غير مدعوم"] as Row),
      ] as Row[],
    },
    {
      key: "features",
      label: "الواجهات",
      rows: Object.entries(fp?.features ?? {}).map(([k, v]: any) => [
        v?.label ?? k,
        `${v?.available ? "متاح" : "غير متاح"} · ${v?.category ?? ""} · ${v?.note ?? ""}`,
      ]) as Row[],
    },
  ];
}

export default function DeviceProfile({ fp, compact = false }: { fp: any; compact?: boolean }) {
  const tabs = tabsFor(fp);
  const [active, setActive] = useState(tabs[0].key);
  const current = tabs.find((t) => t.key === active) ?? tabs[0];
  const available = Object.values(fp?.features ?? {}).filter((f: any) => f?.available).length;

  return (
    <div>
      <div className="mb-3 flex flex-wrap gap-1.5">
        {tabs.map((t) => (
          <button
            key={t.key}
            onClick={() => setActive(t.key)}
            className={`rounded-lg px-2.5 py-1.5 text-[11px] transition-colors ${
              active === t.key
                ? "bg-cyan-400/15 text-cyan-200 ring-1 ring-cyan-400/30"
                : "text-slate-400 hover:bg-white/5"
            }`}
          >
            {t.label}
            {t.key === "features" && <span className="ml-1 text-[9px] text-slate-500">{available}</span>}
          </button>
        ))}
      </div>
      <div className={compact ? "max-h-[320px] overflow-y-auto scroll-thin pr-1" : ""}>
        <Table rows={current.rows} />
      </div>
    </div>
  );
}
