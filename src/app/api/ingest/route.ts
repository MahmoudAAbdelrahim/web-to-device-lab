import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { evaluateSession, deviceHash, deviceLabel } from "@/lib/engine";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const sessionId = body?.sessionId as string | undefined;
  const data = body?.data;
  if (!sessionId || !data) {
    return NextResponse.json({ error: "missing_fields" }, { status: 400 });
  }

  const session = await prisma.session.findUnique({ where: { id: sessionId } });
  if (!session) return NextResponse.json({ error: "session_not_found" }, { status: 404 });

  const hash = deviceHash(data);
  const label = deviceLabel(data);

  const existing = await prisma.device.findUnique({ where: { hash } });
  const isNewDevice = !existing || existing.lastSessionId !== sessionId;
  const device = await prisma.device.upsert({
    where: { hash },
    create: {
      hash,
      label,
      visits: 1,
      lastSessionId: sessionId,
      lastIp: session.ip,
    },
    update: {
      label,
      lastSeen: new Date(),
      lastSessionId: sessionId,
      lastIp: session.ip,
      ...(isNewDevice ? { visits: { increment: 1 } } : {}),
    },
  });

  await prisma.fingerprint.create({
    data: {
      sessionId,
      hash,
      data,
      ip: session.ip,
      ua: session.userAgent,
    },
  });

  await prisma.session.update({
    where: { id: sessionId },
    data: { deviceHash: hash, label },
  });

  const available = Object.values(data?.features ?? {}).filter((f: any) => f?.available).length;
  await prisma.event.create({
    data: {
      sessionId,
      stageIndex: 2,
      level: "success",
      source: "web",
      title: "بصمة كاملة وصلت من المتصفح",
      detail: `${label} · ${available} واجهة متاحة · بصمة ${hash} · زيارة رقم ${device.visits}`,
      data: {
        hash,
        model: data?.uaData?.highEntropy?.model ?? null,
        platformVersion: data?.uaData?.highEntropy?.platformVersion ?? null,
        canvas: data?.canvas?.hash ?? null,
        webgl: data?.webgl?.unmaskedRenderer ?? data?.webgl?.renderer ?? null,
        returning: device.visits > 1,
      },
    },
  });

  await evaluateSession(sessionId);

  return NextResponse.json({
    ok: true,
    hash,
    label,
    visits: device.visits,
    returning: device.visits > 1,
  });
}
