/* تقريب البصمة: نفس الجهاز ممكن يغيّر Canvas/Audio بين تحميل وتحميل (خصوصًا iOS). */

function mdnsId(fp: any): string {
  const c = fp?.webrtc?.candidates?.[0];
  const m = String(c ?? "").match(/([0-9a-f]{8}-[0-9a-f-]{8,})\.local/i);
  return m ? m[1].toLowerCase() : "";
}

function osOf(fp: any): string {
  return String(fp?.uaData?.highEntropy?.platformVersion ?? fp?.core?.uaPlatform ?? "");
}

function screenOf(fp: any): string {
  return `${fp?.screen?.width ?? 0}x${fp?.screen?.height ?? 0}@${fp?.screen?.dpr ?? 0}`;
}

export function similarity(a: any, b: any): number {
  const pairs: [any, any][] = [
    [a?.core?.uaPlatform, b?.core?.uaPlatform],
    [osOf(a), osOf(b)],
    [screenOf(a), screenOf(b)],
    [a?.webgl?.unmaskedRenderer ?? a?.webgl?.renderer, b?.webgl?.unmaskedRenderer ?? b?.webgl?.renderer],
    [a?.webgl?.unmaskedVendor ?? a?.webgl?.vendor, b?.webgl?.unmaskedVendor ?? b?.webgl?.vendor],
    [a?.webgl?.maxTexture, b?.webgl?.maxTexture],
    [a?.hardware?.webglExtensionsCount ?? a?.webgl?.extensions, b?.hardware?.webglExtensionsCount ?? b?.webgl?.extensions],
    [a?.fonts?.count, b?.fonts?.count],
    [a?.audio?.voices?.count, b?.audio?.voices?.count],
    [a?.hardware?.cores ?? a?.core?.hardwareConcurrency, b?.hardware?.cores ?? b?.core?.hardwareConcurrency],
    [a?.core?.timezone, b?.core?.timezone],
    [(a?.core?.languages ?? []).join(","), (b?.core?.languages ?? []).join(",")],
    [a?.storage?.quotaMB, b?.storage?.quotaMB],
    [mdnsId(a), mdnsId(b)],
    [a?.canvas?.hash, b?.canvas?.hash],
    [a?.audio?.hash, b?.audio?.hash],
  ];
  let matches = 0;
  let counted = 0;
  for (const [x, y] of pairs) {
    if (x === undefined || x === null || x === "" || x === 0) continue;
    counted++;
    if (String(x) === String(y)) matches++;
  }
  return counted ? matches / counted : 0;
}

export function isSameDevice(a: any, b: any, ipA: string | null, ipB: string | null): boolean {
  if (!ipA || !ipB || ipA !== ipB) return false;
  if (String(a?.core?.uaPlatform ?? "") !== String(b?.core?.uaPlatform ?? "")) return false;
  if (osOf(a) !== osOf(b)) return false;
  if (screenOf(a) !== screenOf(b)) return false;
  return similarity(a, b) >= 0.8;
}

export function parseOs(ua: string): string | null {
  const u = String(ua || "");
  const ios = u.match(/iPhone OS ([0-9_]+)/i);
  if (ios) return `iOS ${ios[1].replace(/_/g, ".")}`;
  const ipad = u.match(/CPU OS ([0-9_]+)/i);
  if (ipad) return `iPadOS ${ipad[1].replace(/_/g, ".")}`;
  const android = u.match(/Android ([0-9.]+)/i);
  if (android) return `Android ${android[1]}`;
  const win = u.match(/Windows NT ([0-9.]+)/i);
  if (win) return `Windows NT ${win[1]}`;
  const mac = u.match(/Mac OS X ([0-9_]+)/i);
  if (mac) return `macOS ${mac[1].replace(/_/g, ".")}`;
  return null;
}

export function parseFormFactor(ua: string, touchPoints: number): string {
  const u = String(ua || "");
  if (/iPad|Tablet/i.test(u)) return "tablet";
  if (/iPhone|iPod|Android.*Mobile|Mobile\/|Mobile Safari/i.test(u)) return "mobile";
  return touchPoints > 0 ? "mobile" : "desktop";
}
