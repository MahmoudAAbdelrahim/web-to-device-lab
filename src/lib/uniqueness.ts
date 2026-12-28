export interface Factor {
  label: string;
  points: number;
  max: number;
  note: string;
}

export interface Uniqueness {
  score: number;
  factors: Factor[];
  oneIn: number;
  verdict: string;
}

const COMMON_RESOLUTIONS = new Set([
  "1920x1080", "1366x768", "1440x900", "1536x864", "1280x720", "2560x1440",
  "390x844", "393x852", "412x915", "360x800", "414x896", "384x854",
]);

const COMMON_ZONES = new Set([
  "Africa/Cairo", "UTC", "Europe/London", "America/New_York", "Europe/Berlin",
  "Asia/Riyadh", "Asia/Dubai", "Asia/Kolkata",
]);

function round(n: number) {
  return Math.round(n * 10) / 10;
}

export function scoreFingerprint(fp: any): Uniqueness {
  const factors: Factor[] = [];
  const add = (label: string, points: number, max: number, note: string) => {
    factors.push({ label, points: round(points), max, note });
  };

  const canvas = fp?.canvas?.hash;
  add(
    "بصمة Canvas",
    canvas && canvas !== "unavailable" ? 10 : 0,
    10,
    canvas && canvas !== "unavailable" ? "رسمة الرسوميات اتنفذت وطلعت بصمة ثابتة" : "Canvas مش متاح"
  );

  const audio = fp?.audio?.hash;
  add(
    "بصمة الصوت (AudioContext)",
    audio && audio !== "unavailable" && audio !== "blocked" ? 8 : 0,
    8,
    audio === "blocked" ? "معالجة الصوت متعطلة — ده بيقلل التفرّد" : "بصمة معالجة الصوت"
  );

  const gpu = String(fp?.webgl?.unmaskedRenderer ?? fp?.webgl?.renderer ?? "");
  let gpuPoints = 12;
  if (!gpu) gpuPoints = 0;
  else if (/intel|iris|uhd/i.test(gpu)) gpuPoints = 5;
  else if (/apple m/i.test(gpu)) gpuPoints = 6;
  else if (/adreno|mali|powervr/i.test(gpu)) gpuPoints = 6;
  else if (/nvidia|geforce|rtx|gtx|radeon|amd/i.test(gpu)) gpuPoints = 10;
  add("كارت الرسوميات", gpuPoints, 12, gpu ? gpu.slice(0, 60) : "مش متاح");

  const ext = fp?.hardware?.webglExtensionsCount ?? fp?.webgl?.extensions ?? 0;
  add("إضافات WebGL", Math.min(ext, 40) / 40 * 10, 10, `${ext} إضافة`);

  const fonts = fp?.fonts?.count ?? 0;
  add("عدد الخطوط", Math.min(fonts, 60) / 60 * 12, 12, `${fonts} خط متعرّف عليه`);

  const res = `${fp?.screen?.width ?? 0}x${fp?.screen?.height ?? 0}`;
  add("دقة الشاشة", COMMON_RESOLUTIONS.has(res) ? 2 : 10, 10, COMMON_RESOLUTIONS.has(res) ? `${res} — دقة شائعة` : `${res} — دقة غير شائعة`);

  const dpr = fp?.screen?.dpr ?? 1;
  add("كثافة البكسل", dpr === 1 || dpr === 2 ? 2 : 8, 8, `dpr = ${dpr}`);

  const tz = fp?.core?.timezone ?? "";
  add("المنطقة الزمنية", COMMON_ZONES.has(tz) ? 2 : 7, 7, tz || "غير متاح");

  const langs = fp?.core?.languages?.length ?? 0;
  add("اللغات", langs > 1 ? 5 : 2, 5, `${langs} لغة`);

  const voices = fp?.audio?.voices?.count ?? 0;
  add("أصوات النظام", Math.min(voices, 30) / 30 * 8, 8, `${voices} صوت`);

  const cores = fp?.hardware?.cores ?? fp?.core?.hardwareConcurrency ?? 0;
  const mem = fp?.hardware?.deviceMemoryGB ?? fp?.core?.deviceMemory ?? 0;
  add("المعالج والذاكرة", cores >= 8 && mem >= 8 ? 8 : cores >= 4 ? 5 : 3, 8, `${cores} نواة · ${mem} GB`);

  const touch = fp?.input?.maxTouchPoints ?? fp?.core?.maxTouchPoints ?? 0;
  add("نوع الجهاز", touch > 0 ? 5 : 2, 5, touch > 0 ? "لمس — موبايل/تابلت" : "ديسكتوب");

  const kb = fp?.input?.keyboard?.available;
  add("خريطة الكيبورد", kb ? 5 : 0, 5, kb ? `${fp?.input?.keyboard?.count ?? 0} مفتاح` : "مش متاحة");

  const totalMax = factors.reduce((s, f) => s + f.max, 0);
  const totalPoints = factors.reduce((s, f) => s + f.points, 0);
  const score = Math.max(0, Math.min(100, Math.round((totalPoints / totalMax) * 100)));
  const oneIn = Math.max(2, Math.round(Math.pow(1.12, score)));

  const verdict =
    score >= 70 ? "نادر — سهل تمييزه" : score >= 45 ? "متوسط التفرّد" : "شائع نسبيًا";

  return { score, factors, oneIn, verdict };
}

export const HARDENING_TIPS: { tip: string; effect: string }[] = [
  { tip: "استخدم متصفح مختلف (Firefox أو Brave) بدل Chrome", effect: "يغيّر Canvas وWebGL وأصوات النظام — أكبر أثر على الدرجة" },
  { tip: "فعّل مقاومة البصمة (Firefox: privacy.resistFingerprinting)", effect: "يقلل دقة الشاشة والخطوط والمنطقة الزمنية" },
  { tip: "وضع التصفح المتخفي / نافذة جديدة", effect: "مش بيمنع البصمة — بس بيمسح الكوكيز. الدرجة تقل شوية مش تختفي" },
  { tip: "اقفل JavaScript للمواقع اللي مش محتاجها", effect: "بيمنع Canvas/WebGL/Audio خالص — الدرجة تنزل لأقل من 20" },
  { tip: "قلل الخطوط المثبتة على الجهاز", effect: "عدد الخطوط عامل من أكبر عوامل التفرّد" },
  { tip: "استخدم شبكة/VPN مختلف", effect: "يغيّر الـIP والموقع التقريبي، لكن مش بيأثر على بصمة الجهاز" },
  { tip: "امنع صلاحيات الكاميرا/الموقع/الإشعارات", effect: "مش بتأثر على الدرجة — دي أصلاً محتاجة موافقة، بس بتقلل البيانات الحساسة" },
];
