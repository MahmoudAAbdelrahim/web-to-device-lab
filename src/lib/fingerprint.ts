/* eslint-disable @typescript-eslint/no-explicit-any */

export type Dict = Record<string, any>;

function hashString(input: string): string {
  let h1 = 0x811c9dc5;
  let h2 = 0x01000193;
  for (let i = 0; i < input.length; i++) {
    const c = input.charCodeAt(i);
    h1 = (h1 ^ c) * 0x01000193;
    h2 = (h2 + c * (i + 7)) ^ (h2 << 5);
    h1 >>>= 0;
    h2 >>>= 0;
  }
  return (h1 >>> 0).toString(16).padStart(8, "0") + (h2 >>> 0).toString(16).padStart(8, "0");
}

function safe(fn: () => any, fallback: any): any {
  try {
    return fn();
  } catch {
    return fallback;
  }
}

async function safeAsync(fn: () => Promise<any>, fallback: any): Promise<any> {
  try {
    return await fn();
  } catch {
    return fallback;
  }
}

const FONT_CANDIDATES = [
  "Arial", "Arial Black", "Arial Narrow", "Calibri", "Cambria", "Candara", "Comic Sans MS",
  "Consolas", "Courier New", "Georgia", "Impact", "Lucida Console", "Lucida Sans Unicode",
  "Microsoft Sans Serif", "Palatino Linotype", "Segoe UI", "Tahoma", "Times New Roman",
  "Trebuchet MS", "Verdana", "Roboto", "Noto Sans", "Noto Naskh Arabic", "Noto Kufi Arabic",
  "Amiri", "Cairo", "Tajawal", "Almarai", "Droid Arabic Kufi", "Droid Sans Arabic",
  "Helvetica", "Helvetica Neue", "Menlo", "Monaco", "San Francisco", "Ubuntu", "Cantarell",
  "DejaVu Sans", "Liberation Sans", "FreeSans", "Nimbus Sans", "Samsung Sans", "One UI Sans",
  "Xiaomi Sans", "MiSans", "HarmonyOS Sans", "OPPO Sans", "Vivo Sans", "PingFang SC",
];

function detectFonts(): { count: number; list: string[] } {
  const base = ["monospace", "sans-serif", "serif"];
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d");
  if (!ctx) return { count: 0, list: [] };
  const test = "mmmmmmmmmmlliWWQ@#";
  const sizes: Record<string, number> = {};
  for (const b of base) {
    ctx.font = `72px ${b}`;
    sizes[b] = ctx.measureText(test).width;
  }
  const found: string[] = [];
  for (const font of FONT_CANDIDATES) {
    let detected = false;
    for (const b of base) {
      ctx.font = `72px "${font}", ${b}`;
      const w = ctx.measureText(test).width;
      if (Math.abs(w - sizes[b]) > 0.4) {
        detected = true;
        break;
      }
    }
    if (detected) found.push(font);
  }
  return { count: found.length, list: found };
}

function canvasFingerprint(): { hash: string; width: number; height: number } {
  const canvas = document.createElement("canvas");
  canvas.width = 320;
  canvas.height = 80;
  const ctx = canvas.getContext("2d");
  if (!ctx) return { hash: "unavailable", width: 0, height: 0 };
  const grad = ctx.createLinearGradient(0, 0, 320, 80);
  grad.addColorStop(0, "#0ea5e9");
  grad.addColorStop(0.5, "#a855f7");
  grad.addColorStop(1, "#f59e0b");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 320, 80);
  ctx.font = "20px Arial";
  ctx.fillStyle = "rgba(255,255,255,0.85)";
  ctx.fillText("Web-to-Device Lab · بصمة", 12, 34);
  ctx.strokeStyle = "rgba(0,0,0,0.5)";
  ctx.beginPath();
  ctx.arc(250, 40, 26, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = "rgba(255,0,80,0.35)";
  ctx.fillText("نص عربي English 0123456789", 12, 62);
  const data = canvas.toDataURL();
  return { hash: hashString(data), width: canvas.width, height: canvas.height };
}

function webglInfo(): Dict {
  const canvas = document.createElement("canvas");
  const gl = (canvas.getContext("webgl2") || canvas.getContext("webgl")) as WebGLRenderingContext | null;
  if (!gl) return { available: false };
  const dbg = gl.getExtension("WEBGL_debug_renderer_info");
  const vendor = safe(() => gl.getParameter(gl.VENDOR), "");
  const renderer = safe(() => gl.getParameter(gl.RENDERER), "");
  const unmaskedVendor = dbg ? safe(() => gl.getParameter(dbg.UNMASKED_VENDOR_WEBGL), "") : "";
  const unmaskedRenderer = dbg ? safe(() => gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL), "") : "";
  return {
    available: true,
    vendor,
    renderer,
    unmaskedVendor,
    unmaskedRenderer,
    version: safe(() => gl.getParameter(gl.VERSION), ""),
    shading: safe(() => gl.getParameter(gl.SHADING_LANGUAGE_VERSION), ""),
    maxTexture: safe(() => gl.getParameter(gl.MAX_TEXTURE_SIZE), 0),
    extensions: safe(() => gl.getSupportedExtensions()?.length ?? 0, 0),
    webgl2: !!canvas.getContext("webgl2"),
  };
}

async function webgpuInfo(): Promise<Dict> {
  const gpu = (navigator as any).gpu;
  if (!gpu) return { available: false };
  return safeAsync(async () => {
    const adapter = await gpu.requestAdapter();
    if (!adapter) return { available: true, adapter: null };
    const info = adapter.info ?? {};
    return {
      available: true,
      adapter: {
        vendor: info.vendor ?? "",
        architecture: info.architecture ?? "",
        device: info.device ?? "",
        description: info.description ?? "",
      },
    };
  }, { available: true, adapter: null });
}

async function audioFingerprint(): Promise<{ hash: string }> {
  const Ctx = (window as any).OfflineAudioContext || (window as any).webkitOfflineAudioContext;
  if (!Ctx) return { hash: "unavailable" };
  try {
    const ctx = new Ctx(1, 44100, 44100);
    const osc = ctx.createOscillator();
    osc.type = "triangle";
    osc.frequency.value = 10000;
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -50;
    comp.knee.value = 40;
    comp.ratio.value = 12;
    comp.attack.value = 0;
    comp.release.value = 0.25;
    osc.connect(comp);
    comp.connect(ctx.destination);
    osc.start(0);
    const buffer = await ctx.startRendering();
    const data = buffer.getChannelData(0);
    let sum = 0;
    for (let i = 4500; i < 5000; i++) sum += Math.abs(data[i]);
    return { hash: hashString(sum.toString()) };
  } catch {
    return { hash: "blocked" };
  }
}

async function webrtcProbe(): Promise<Dict> {
  const RTC = (window as any).RTCPeerConnection || (window as any).webkitRTCPeerConnection;
  if (!RTC) return { supported: false, candidates: [], mdnsCount: 0, ipCount: 0 };
  return new Promise((resolve) => {
    const candidates: string[] = [];
    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      const mdnsCount = candidates.filter((c) => c.includes(".local")).length;
      const ipCount = candidates.filter((c) => /\b(?:\d{1,3}\.){3}\d{1,3}\b/.test(c) && !c.includes(".local")).length;
      resolve({ supported: true, candidates, mdnsCount, ipCount });
    };
    try {
      const pc = new RTC({ iceServers: [] });
      pc.createDataChannel("lab");
      pc.onicecandidate = (e: any) => {
        if (e.candidate && e.candidate.candidate) candidates.push(e.candidate.candidate);
      };
      pc.createOffer()
        .then((offer: any) => pc.setLocalDescription(offer))
        .catch(() => finish());
      setTimeout(() => {
        try {
          pc.close();
        } catch {}
        finish();
      }, 1200);
    } catch {
      finish();
    }
  });
}

const FEATURE_MAP: { key: string; label: string; category: string; note: string; get: () => boolean }[] = [
  { key: "geolocation", label: "Geolocation API", category: "حساس", note: "محتاج إذن موقع", get: () => "geolocation" in navigator },
  { key: "mediaDevices", label: "Camera / Microphone", category: "حساس", note: "محتاج إذن كاميرا/ميكروفون", get: () => !!(navigator as any).mediaDevices?.getUserMedia },
  { key: "bluetooth", label: "Web Bluetooth", category: "حساس", note: "محتاج اختيار جهاز + إذن", get: () => "bluetooth" in navigator },
  { key: "usb", label: "WebUSB", category: "حساس", note: "محتاج اختيار جهاز", get: () => "usb" in navigator },
  { key: "serial", label: "Web Serial", category: "حساس", note: "محتاج اختيار منفذ", get: () => "serial" in navigator },
  { key: "nfc", label: "Web NFC", category: "حساس", note: "محتاج إذن + لمس", get: () => "NDEFReader" in window },
  { key: "contacts", label: "Contact Picker", category: "حساس", note: "المستخدم بيختار جهة الاتصال بنفسه", get: () => "contacts" in navigator },
  { key: "clipboard", label: "Clipboard API", category: "حساس", note: "القراءة محتاجة إيماءة المستخدم", get: () => !!(navigator as any).clipboard },
  { key: "share", label: "Web Share", category: "حساس", note: "محتاج ضغطة من المستخدم", get: () => "share" in navigator },
  { key: "fileSystem", label: "File System Access", category: "حساس", note: "بيفتح ملف/مجلد اختاره المستخدم", get: () => "showOpenFilePicker" in window },
  { key: "idle", label: "Idle Detection", category: "حساس", note: "محتاج إذن", get: () => "IdleDetector" in window },
  { key: "screenDetails", label: "Window Management", category: "حساس", note: "محتاج إذن + إيماءة", get: () => "getScreenDetails" in window },
  { key: "webgpu", label: "WebGPU", category: "رسم", note: "متاح من غير إذن", get: () => "gpu" in navigator },
  { key: "webgl2", label: "WebGL 2", category: "رسم", note: "متاح من غير إذن", get: () => !!document.createElement("canvas").getContext("webgl2") },
  { key: "webassembly", label: "WebAssembly", category: "تنفيذ", note: "بايت كود جوه صندوق الرمل — مش كود أصلي", get: () => typeof WebAssembly === "object" },
  { key: "serviceWorker", label: "Service Worker", category: "تخزين", note: "بيشتغل في نطاق الموقع بس", get: () => "serviceWorker" in navigator },
  { key: "indexedDB", label: "IndexedDB", category: "تخزين", note: "مخزن معزول للأصل", get: () => "indexedDB" in window },
  { key: "storage", label: "Storage Manager", category: "تخزين", note: "بيقرأ الحصة المتاحة", get: () => !!(navigator as any).storage?.estimate },
  { key: "battery", label: "Battery Status", category: "جهاز", note: "متاح في بعض المتصفحات", get: () => "getBattery" in navigator },
  { key: "connection", label: "Network Information", category: "شبكة", note: "نوع الشبكة وسرعتها التقديرية", get: () => "connection" in navigator },
  { key: "accelerometer", label: "Accelerometer", category: "حساسات", note: "محتاج إذن على iOS", get: () => "Accelerometer" in window },
  { key: "gyroscope", label: "Gyroscope", category: "حساسات", note: "محتاج إذن على iOS", get: () => "Gyroscope" in window },
  { key: "magnetometer", label: "Magnetometer", category: "حساسات", note: "محتاج إذن على iOS", get: () => "Magnetometer" in window },
  { key: "ambientLight", label: "Ambient Light", category: "حساسات", note: "نادراً ما يكون متاح", get: () => "AmbientLightSensor" in window },
  { key: "orientation", label: "Device Orientation", category: "حساسات", note: "محتاج إذن على iOS", get: () => "DeviceOrientationEvent" in window },
  { key: "motion", label: "Device Motion", category: "حساسات", note: "محتاج إذن على iOS", get: () => "DeviceMotionEvent" in window },
  { key: "vibrate", label: "Vibration", category: "جهاز", note: "اهتزاز فقط — مفيش قراءة", get: () => "vibrate" in navigator },
  { key: "notification", label: "Notifications", category: "حساس", note: "محتاج إذن", get: () => "Notification" in window },
  { key: "push", label: "Push API", category: "حساس", note: "محتاج إذن + Service Worker", get: () => "PushManager" in window },
  { key: "credentials", label: "Credential Management", category: "حساس", note: "محتاج إيماءة", get: () => "credentials" in navigator },
  { key: "payment", label: "Payment Request", category: "حساس", note: "محتاج إيماءة + بطاقة", get: () => "PaymentRequest" in window },
  { key: "speech", label: "Speech Synthesis", category: "جهاز", note: "أصوات النظام المتاحة", get: () => "speechSynthesis" in window },
  { key: "xr", label: "WebXR", category: "جهاز", note: "محتاج جهاز + إذن", get: () => "xr" in navigator },
  { key: "wakeLock", label: "Wake Lock", category: "جهاز", note: "منع إطفاء الشاشة", get: () => "wakeLock" in navigator },
];

async function permissionsProbe(): Promise<Dict> {
  const names = [
    "geolocation", "notifications", "camera", "microphone", "clipboard-read",
    "clipboard-write", "persistent-storage", "push", "midi", "background-sync",
    "accelerometer", "gyroscope", "magnetometer", "screen-wake-lock", "storage-access",
  ];
  const out: Dict = {};
  for (const name of names) {
    try {
      const status = await (navigator as any).permissions.query({ name });
      out[name] = status.state;
    } catch {
      out[name] = "unsupported";
    }
  }
  return out;
}

export async function collectFingerprint(): Promise<Dict> {
  const nav = navigator as any;
  const uaData = nav.userAgentData;
  let highEntropy: Dict = {};
  if (uaData?.getHighEntropyValues) {
    highEntropy = await safeAsync(
      () =>
        uaData.getHighEntropyValues([
          "model", "platformVersion", "architecture", "bitness",
          "fullVersionList", "uaFullVersion", "wow64", "formFactors",
        ]),
      {}
    );
  }

  const screenInfo = safe(() => ({
    width: window.screen.width,
    height: window.screen.height,
    availWidth: window.screen.availWidth,
    availHeight: window.screen.availHeight,
    colorDepth: window.screen.colorDepth,
    pixelDepth: window.screen.pixelDepth,
    dpr: window.devicePixelRatio,
    orientation: (screen.orientation as any)?.type ?? "",
    colorGamut: (window.matchMedia("(color-gamut: p3)").matches ? "p3" : "srgb"),
    hdr: window.matchMedia("(dynamic-range: high)").matches,
  }), {});

  const [canvas, webgl, gpu, audio, webrtc, permissions] = await Promise.all([
    Promise.resolve(safe(canvasFingerprint, { hash: "unavailable", width: 0, height: 0 })),
    Promise.resolve(safe(webglInfo, { available: false })),
    webgpuInfo(),
    audioFingerprint(),
    webrtcProbe(),
    permissionsProbe(),
  ]);

  const fonts = safe(detectFonts, { count: 0, list: [] });

  const features: Dict = {};
  for (const f of FEATURE_MAP) {
    features[f.key] = {
      label: f.label,
      category: f.category,
      note: f.note,
      available: safe(f.get, false),
    };
  }

  const connection = nav.connection ?? nav.mozConnection ?? nav.webkitConnection;
  const storage = await safeAsync(async () => {
    const est = await nav.storage?.estimate?.();
    return {
      quotaMB: est?.quota ? Math.round(est.quota / 1048576) : null,
      usageMB: est?.usage ? Math.round((est.usage / 1048576) * 10) / 10 : null,
      persisted: (await nav.storage?.persisted?.()) ?? false,
    };
  }, {});

  const battery = await safeAsync(async () => {
    if (!nav.getBattery) return { supported: false };
    const b = await nav.getBattery();
    return {
      supported: true,
      charging: b.charging,
      level: Math.round(b.level * 100),
      chargingTime: b.chargingTime,
      dischargingTime: b.dischargingTime,
    };
  }, { supported: false });

  let media: Dict = { audioinput: 0, videoinput: 0, audiooutput: 0 };
  try {
    const devices = await nav.mediaDevices?.enumerateDevices?.();
    if (devices) {
      media = { audioinput: 0, videoinput: 0, audiooutput: 0 };
      for (const d of devices) {
        if (d.kind === "audioinput") media.audioinput++;
        if (d.kind === "videoinput") media.videoinput++;
        if (d.kind === "audiooutput") media.audiooutput++;
      }
      media.labelsVisible = devices.some((d: any) => !!d.label);
    }
  } catch {}

  return {
    version: 1,
    collectedAt: new Date().toISOString(),
    core: {
      userAgent: nav.userAgent,
      uaPlatform: nav.platform,
      vendor: nav.vendor,
      language: nav.language,
      languages: nav.languages,
      timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
      timezoneOffset: new Date().getTimezoneOffset(),
      locale: Intl.DateTimeFormat().resolvedOptions().locale,
      hardwareConcurrency: nav.hardwareConcurrency,
      deviceMemory: nav.deviceMemory,
      maxTouchPoints: nav.maxTouchPoints,
      cookieEnabled: nav.cookieEnabled,
      doNotTrack: nav.doNotTrack,
      pdfViewer: nav.pdfViewerEnabled,
      webdriver: nav.webdriver,
      reducedMotion: window.matchMedia("(prefers-reduced-motion: reduce)").matches,
      darkMode: window.matchMedia("(prefers-color-scheme: dark)").matches,
    },
    uaData: {
      available: !!uaData,
      platform: uaData?.platform,
      mobile: uaData?.mobile,
      brands: uaData?.brands,
      highEntropy,
    },
    screen: screenInfo,
    canvas,
    webgl,
    webgpu: gpu,
    audio,
    fonts,
    network: {
      effectiveType: connection?.effectiveType,
      downlink: connection?.downlink,
      rtt: connection?.rtt,
      saveData: connection?.saveData,
      type: connection?.type,
    },
    battery,
    webrtc,
    permissions,
    features,
    storage,
    media,
    sensors: {
      accelerometer: "Accelerometer" in window,
      gyroscope: "Gyroscope" in window,
      magnetometer: "Magnetometer" in window,
      ambientLight: "AmbientLightSensor" in window,
      orientationEvent: "DeviceOrientationEvent" in window,
      motionEvent: "DeviceMotionEvent" in window,
    },
  };
}

export const BOUNDARIES: { key: string; title: string; reason: string }[] = [
  { key: "files", title: "ملفات الجهاز", reason: "مفيش API يقرأ ملفات الجهاز. File System Access بيفتح بس الملف اللي المستخدم بيختاره بنفسه." },
  { key: "apps", title: "التطبيقات المثبتة", reason: "مفيش API بيقرأ قائمة التطبيقات. Contact Picker بيعرض جهات الاتصال اللي المستخدم بيختارها فقط." },
  { key: "sms", title: "الرسائل وجهات الاتصال", reason: "مفيش وصول لـ SMS أو جهات الاتصال من المتصفح نهائيًا." },
  { key: "camera", title: "الكاميرا والميكروفون", reason: "محتاج إذن صريح لكل موقع. من غير إذن، getUserMedia بيرفض فورًا." },
  { key: "location", title: "الموقع الدقيق", reason: "محتاج إذن. من غير إذن، الموقع التقريبي من IP بس." },
  { key: "native", title: "تنفيذ كود أصلي (RCE)", reason: "مفيش API في المتصفح بينفذ كود أصلي. كل JavaScript جوه Renderer معزول." },
  { key: "install", title: "تثبيت تطبيق", reason: "التنزيل ممكن، لكن التثبيت محتاج موافقة المستخدم وتأكيد «مصدر غير معروف»." },
  { key: "network", title: "أجهزة الشبكة التانية", reason: "مفيش API يفحص الشبكة المحلية. WebRTC بيخفي الـIP المحلي بـ mDNS." },
];
