import { prisma } from "./prisma";

export async function getSnapshot(sessionId: string) {
  const session = await prisma.session.findUnique({
    where: { id: sessionId },
    include: {
      stages: { orderBy: { index: "asc" } },
      events: { orderBy: { ts: "desc" }, take: 80 },
      fingerprints: { orderBy: { createdAt: "desc" }, take: 1 },
    },
  });
  if (!session) return null;

  const fp = session.fingerprints[0]?.data ?? null;
  const device = session.deviceHash
    ? await prisma.device.findUnique({ where: { hash: session.deviceHash } })
    : null;

  return {
    session: {
      id: session.id,
      createdAt: session.createdAt,
      updatedAt: session.updatedAt,
      status: session.status,
      currentStage: session.currentStage,
      ip: session.ip,
      country: session.country,
      city: session.city,
      userAgent: session.userAgent,
      deviceHash: session.deviceHash,
      label: session.label,
    },
    stages: session.stages.map((s) => ({
      index: s.index,
      state: s.state,
      evidence: (s.evidence as string[] | null) ?? [],
    })),
    events: session.events.map((e) => ({
      id: e.id,
      ts: e.ts,
      level: e.level,
      source: e.source,
      title: e.title,
      detail: e.detail,
      stageIndex: e.stageIndex,
    })),
    fingerprint: fp,
    device: device
      ? {
          hash: device.hash,
          visits: device.visits,
          firstSeen: device.firstSeen,
          lastSeen: device.lastSeen,
          label: device.label,
        }
      : null,
    counts: {
      events: session.events.length,
      fingerprints: session.fingerprints.length,
    },
  };
}

export type Snapshot = NonNullable<Awaited<ReturnType<typeof getSnapshot>>>;
