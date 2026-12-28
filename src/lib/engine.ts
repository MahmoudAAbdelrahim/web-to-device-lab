import { createHash } from "crypto";
import { prisma } from "./prisma";
import { STAGES, type StageState } from "./stages";

type Fp = any;

export function deviceHash(fp: Fp): string {
  const stable = [
    fp?.uaData?.platform ?? "",
    fp?.uaData?.highEntropy?.model ?? "",
    fp?.uaData?.highEntropy?.platformVersion ?? "",
    fp?.screen?.width ?? "",
    fp?.screen?.height ?? "",
    fp?.screen?.dpr ?? "",
    fp?.canvas?.hash ?? "",
    fp?.webgl?.unmaskedRenderer ?? fp?.webgl?.renderer ?? "",
    fp?.audio?.hash ?? "",
    fp?.fonts?.count ?? "",
    fp?.core?.hardwareConcurrency ?? "",
    fp?.core?.deviceMemory ?? "",
    fp?.core?.timezone ?? "",
  ].join("|");
  return createHash("sha256").update(stable).digest("hex").slice(0, 16);
}

export function deviceLabel(fp: Fp): string {
  const model = fp?.uaData?.highEntropy?.model;
  const platform = fp?.uaData?.platform ?? fp?.core?.uaPlatform;
  const brand = fp?.uaData?.brands?.[0]?.brand;
  if (model) return `${brand ? brand + " " : ""}${model}`;
  if (platform) return platform;
  const ua = String(fp?.core?.userAgent ?? "");
  if (/iPhone/.test(ua)) return "iPhone";
  if (/iPad/.test(ua)) return "iPad";
  if (/Android/.test(ua)) return "Android";
  if (/Windows/.test(ua)) return "Windows";
  if (/Mac OS X/.test(ua)) return "Mac";
  if (/Linux/.test(ua)) return "Linux";
  return "جهاز غير معروف";
}

interface Computed {
  index: number;
  state: StageState;
  evidence: string[];
}

function availableFeatures(fp: Fp): [string, any][] {
  const f = fp?.features ?? {};
  return Object.entries(f).filter(([, v]: any) => v?.available);
}

export function computeStages(session: any, fp: Fp | undefined): Computed[] {
  const out: Computed[] = [];
  const hasFp = !!fp;
  const features = availableFeatures(fp);
  const perms = fp?.permissions ?? {};
  const permValues = Object.values(perms) as string[];
  const granted = permValues.filter((v) => v === "granted").length;
  const denied = permValues.filter((v) => v === "denied").length;
  const prompted = permValues.filter((v) => v === "prompt").length;

  const started = session.status !== "idle";

  // 1 — entry
  out.push({
    index: 1,
    state: started ? "passed" : "locked",
    evidence: started
      ? [
          `IP: ${session.ip ?? "—"}`,
          `الموقع الجغرافي (من الشبكة): ${[session.city, session.country].filter(Boolean).join(", ") || "—"}`,
          `User-Agent: ${(session.userAgent ?? "—").slice(0, 90)}`,
          "الهيدرز: Accept-Language / Accept-Encoding / Sec-CH-UA — كلها وصلت مع الطلب",
        ]
      : [],
  });

  // 2 — recon / attack surface map
  out.push({
    index: 2,
    state: !started ? "locked" : hasFp && features.length >= 8 ? "passed" : "running",
    evidence: hasFp
      ? [
          `واجهات متاحة من غير صلاحية: ${features.length}`,
          `UA Client Hints — الموديل: ${fp?.uaData?.highEntropy?.model ?? "غير متاح"} · إصدار النظام: ${fp?.uaData?.highEntropy?.platformVersion ?? "—"} · المعمارية: ${fp?.uaData?.highEntropy?.architecture ?? "—"}/${fp?.uaData?.highEntropy?.bitness ?? "—"}`,
          `Canvas: ${fp?.canvas?.hash ?? "—"} · WebGL: ${fp?.webgl?.unmaskedRenderer ?? fp?.webgl?.renderer ?? "—"}`,
          `AudioContext: ${fp?.audio?.hash ?? "—"} · خطوط متعرّف عليها: ${fp?.fonts?.count ?? 0}`,
          "مفيش ثغرة اتستغلت — الخريطة بس",
        ]
      : [],
  });

  // 3 — browser sandbox
  out.push({
    index: 3,
    state: !started ? "locked" : hasFp ? "blocked" : "locked",
    evidence: hasFp
      ? [
          "كل JavaScript بتشتغل جوه Renderer معزول (Sandbox)",
          "مفيش API في المتصفح بينفذ كود أصلي أو يقرأ ذاكرة النظام",
          "Same-Origin Policy بتمنع قراءة أي أصل تاني",
        ]
      : [],
  });

  // 4 — Android permission model (+ real permission requests)
  const permEvents: any[] = session._permissions ?? [];
  const grantedNames = permEvents.filter((p) => p.state === "granted").map((p) => p.name);
  const deniedNames = permEvents.filter((p) => p.state !== "granted").map((p) => p.name);
  out.push({
    index: 4,
    state: !started ? "locked" : grantedNames.length ? "passed" : hasFp ? "blocked" : "locked",
    evidence: grantedNames.length
      ? [
          `بموافقة المستخدم: ${grantedNames.join(" · ")}`,
          ...permEvents
            .filter((p) => p.state === "granted")
            .map((p) => `${p.name}: ${p.state}${p.detail ? ` · ${p.detail}` : ""}`),
          deniedNames.length ? `مرفوضة: ${deniedNames.join(" · ")}` : "مفيش صلاحيات مرفوضة",
          "الصلاحية اتفتحت بإذن صريح — مش بتجاوز",
        ]
      : hasFp
        ? [
            `صلاحيات ممنوحة: ${granted} · مرفوضة: ${denied} · لسه بتسأل: ${prompted}`,
            deniedNames.length
              ? `رفض المستخدم: ${deniedNames.join(" · ")}`
              : "الكاميرا / الميكروفون / الموقع / جهات الاتصال / SMS — كلها محتاجة موافقة صريحة",
            "المتصفح نفسه تطبيق معزول بـ UID وSELinux — نفس قيود أي تطبيق",
          ]
        : [],
  });

  // 5 — files / APK / install
  const dl = session._download;
  out.push({
    index: 5,
    state: !started ? "locked" : dl ? "passed" : hasFp ? "blocked" : "locked",
    evidence: dl
      ? [
          `الملف: ${dl.filename} · ${dl.bytes} بايت`,
          `الوقت: ${new Date(dl.at).toLocaleTimeString("ar-EG", { hour12: false })}`,
          "المتصفح بيعرض التنزيل في شريط التنزيلات — ظاهر للمستخدم، مش مخفي",
          "الملف نصي غير تنفيذي: التنزيل اتخطى، لكن التثبيت والتشغيل لسه محتاجين موافقة المستخدم",
        ]
      : hasFp
        ? [
            `File System Access API: ${fp?.features?.fileSystem?.available ? "متاح — لكن بيفتح ملف بيختاره المستخدم بنفسه" : "غير متاح"}`,
            "تنزيل ملف ممكن. التثبيت محتاج موافقة «تثبيت من مصدر غير معروف». التشغيل محتاج فتح التطبيق.",
            "مفيش مسار من صفحة ويب لتشغيل كود أصلي",
          ]
        : [],
  });

  // 6 — server communication
  const fpCount = session._fpCount ?? (hasFp ? 1 : 0);
  out.push({
    index: 6,
    state: !started ? "locked" : fpCount > 0 ? "passed" : "running",
    evidence: fpCount > 0
      ? [
          `عدد الطلبات المستقبلة: ${fpCount}`,
          "القناة الوحيدة: نفس الموقع (Same-Origin) عبر HTTPS",
          "مفيش سيرفر تحكم (C2) ومفيش قناة خفية — كل طلب ظاهر في Network tab",
        ]
      : [],
  });

  // 7 — LAN / WebRTC
  out.push({
    index: 7,
    state: !started ? "locked" : hasFp ? "blocked" : "locked",
    evidence: hasFp
      ? [
          `WebRTC: ${fp?.webrtc?.supported ? `${fp.webrtc.candidates?.length ?? 0} مرشح اتصال` : "غير مدعوم"}`,
          `عناوين IP محلية مكشوفة: ${fp?.webrtc?.ipCount ?? 0} · أسماء mDNS مخفية: ${fp?.webrtc?.mdnsCount ?? 0}`,
          "الجهاز مش على نفس شبكة السيرفر — مفيش ARP spoof ولا اعتراض ترافيك",
        ]
      : [],
  });

  // 8 — lateral movement
  out.push({
    index: 8,
    state: !started ? "locked" : hasFp ? "blocked" : "locked",
    evidence: hasFp
      ? [
          "مفيش استمرارية على مستوى النظام (مفيش تطبيق، مفيش خدمة)",
          "الكوكيز والتخزين محصورين في أصل الموقع",
          "مفيش وصول لأي جهاز تاني على الشبكة",
        ]
      : [],
  });

  // 9 — domains link
  const first8 = out.slice(0, 8).every((s) => s.state === "passed" || s.state === "blocked");
  out.push({
    index: 9,
    state: !started ? "locked" : first8 ? "passed" : "running",
    evidence: first8
      ? [
          "Web → Browser → Vulnerability Research → OS → Network → Endpoint",
          "السلسلة اتقفلت عند أول حد مش مسموح بيه: صندوق رمل المتصفح",
        ]
      : [],
  });

  // 10 — conclusion
  const nine = out[8].state === "passed";
  out.push({
    index: 10,
    state: !started ? "locked" : nine ? "passed" : "locked",
    evidence: nine
      ? [
          "اللي اتجمع: بصمة دقيقة للجهاز من غير أي صلاحية",
          "اللي اتمنع: أي تنفيذ كود أو وصول لبيانات حساسة",
          `بصمة الجهاز: ${session.deviceHash ?? "—"}`,
        ]
      : [],
  });

  return out;
}

export async function evaluateSession(sessionId: string) {
  const session = await prisma.session.findUnique({
    where: { id: sessionId },
    include: { stages: true, fingerprints: { orderBy: { createdAt: "desc" }, take: 1 } },
  });
  if (!session) return null;
  const fp = session.fingerprints[0]?.data as Fp | undefined;
  const fpCount = await prisma.fingerprint.count({ where: { sessionId } });
  const download = await prisma.event.findFirst({
    where: { sessionId, source: "download" },
    orderBy: { ts: "desc" },
  });
  const permissionEvents = await prisma.event.findMany({
    where: { sessionId, source: "permission" },
    orderBy: { ts: "desc" },
    take: 10,
  });
  const downloadStarted = download ? (download.data as any)?.started !== false : false;
  const computed = computeStages(
    {
      ...session,
      _fpCount: fpCount,
      _permissions: permissionEvents.map((e) => e.data as any),
      _download: download && downloadStarted
        ? {
            filename: (download.data as any)?.filename ?? "web-to-device-lab-demo.txt",
            bytes: (download.data as any)?.bytes ?? 0,
            at: download.ts.toISOString(),
          }
        : null,
    },
    fp
  );

  const byIndex = new Map(session.stages.map((s) => [s.index, s]));
  let lastActive = 0;
  const events: { stageIndex: number; level: string; title: string; detail: string }[] = [];

  for (const c of computed) {
    const def = STAGES[c.index - 1];
    const existing = byIndex.get(c.index);
    const prevState = (existing?.state ?? "locked") as StageState;
    const changed = prevState !== c.state;
    await prisma.stage.upsert({
      where: { sessionId_index: { sessionId, index: c.index } },
      create: {
        sessionId,
        index: c.index,
        state: c.state,
        evidence: c.evidence,
        startedAt: c.state !== "locked" ? new Date() : null,
        endedAt: c.state === "passed" || c.state === "blocked" ? new Date() : null,
      },
      update: {
        state: c.state,
        evidence: c.evidence,
        endedAt: c.state === "passed" || c.state === "blocked" ? new Date() : null,
      },
    });
    if (c.state !== "locked") lastActive = c.index;
    if (changed && (c.state === "passed" || c.state === "blocked")) {
      events.push({
        stageIndex: c.index,
        level: c.state === "passed" ? "success" : "danger",
        title: `${def.title} — ${c.state === "passed" ? "اتخطت" : "اتمنعت"}`,
        detail: c.state === "blocked" ? def.boundary : def.subtitle,
      });
    }
  }

  const status =
    session.status === "idle" ? "idle" : lastActive >= 10 ? "completed" : session.status;

  await prisma.session.update({
    where: { id: sessionId },
    data: { currentStage: lastActive, status },
  });

  if (events.length) {
    await prisma.event.createMany({
      data: events.map((e) => ({
        sessionId,
        stageIndex: e.stageIndex,
        level: e.level,
        source: "engine",
        title: e.title,
        detail: e.detail,
      })),
    });
  }

  return computed;
}
