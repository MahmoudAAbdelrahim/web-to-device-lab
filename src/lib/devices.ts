import { prisma } from "./prisma";
import { scoreFingerprint } from "./uniqueness";
import { parseOs, parseFormFactor } from "./match";

export interface DeviceRow {
  hash: string;
  label: string | null;
  model: string | null;
  osVersion: string | null;
  architecture: string | null;
  gpu: string | null;
  visits: number;
  firstSeen: string;
  lastSeen: string;
  lastIp: string | null;
  formFactor: string | null;
  screen: string | null;
  score: number;
  oneIn: number;
  verdict: string;
}

function summarize(hash: string, d: any, fp: any): DeviceRow {
  const he = fp?.uaData?.highEntropy ?? {};
  const uniq = scoreFingerprint(fp);
  return {
    hash,
    label: d.label ?? null,
    model: he.model ?? fp?.core?.uaPlatform ?? null,
    osVersion: he.platformVersion ?? parseOs(fp?.core?.userAgent ?? "") ?? null,
    architecture: he.architecture ? `${he.architecture}/${he.bitness ?? "—"}` : null,
    gpu: fp?.webgl?.unmaskedRenderer ?? fp?.webgl?.renderer ?? null,
    visits: d.visits,
    firstSeen: d.firstSeen.toISOString(),
    lastSeen: d.lastSeen.toISOString(),
    lastIp: d.lastIp ?? null,
    formFactor: parseFormFactor(fp?.core?.userAgent ?? "", fp?.core?.maxTouchPoints ?? 0),
    screen: fp?.screen ? `${fp.screen.width}×${fp.screen.height} @${fp.screen.dpr}x` : null,
    score: uniq.score,
    oneIn: uniq.oneIn,
    verdict: uniq.verdict,
  };
}

export async function listDevices(): Promise<{ devices: DeviceRow[]; totalVisits: number }> {
  const devices = await prisma.device.findMany({ orderBy: { lastSeen: "desc" }, take: 200 });
  if (!devices.length) return { devices: [], totalVisits: 0 };

  const hashes = devices.map((d) => d.hash);
  const fingerprints = await prisma.fingerprint.findMany({
    where: { hash: { in: hashes } },
    orderBy: { createdAt: "desc" },
  });
  const newest = new Map<string, any>();
  for (const f of fingerprints) {
    if (!newest.has(f.hash)) newest.set(f.hash, f.data);
  }

  return {
    devices: devices.map((d) => summarize(d.hash, d, newest.get(d.hash))),
    totalVisits: devices.reduce((sum, d) => sum + d.visits, 0),
  };
}

export async function getDevice(hash: string) {
  const device = await prisma.device.findUnique({ where: { hash } });
  if (!device) return null;
  const fp = await prisma.fingerprint.findFirst({
    where: { hash },
    orderBy: { createdAt: "desc" },
  });
  const sessions = await prisma.session.findMany({
    where: { deviceHash: hash },
    orderBy: { createdAt: "desc" },
    take: 10,
    include: { _count: { select: { events: true } } },
  });
  return {
    device,
    fingerprint: (fp?.data ?? null) as any,
    sessions: sessions.map((s) => ({
      id: s.id,
      createdAt: s.createdAt.toISOString(),
      ip: s.ip,
      stage: s.currentStage,
      events: s._count.events,
    })),
  };
}
