import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { evaluateSession, deviceHash, deviceLabel } from "@/lib/engine";
import { isSameDevice } from "@/lib/match";
import { badRequest, ingestSchema } from "@/lib/schemas";
import { clientKey, hitLimit } from "@/lib/ratelimit";
import { deleteTokenFor } from "@/lib/session-token";

export const dynamic = "force-dynamic";

const MAX_BODY_BYTES = 512 * 1024;

export async function POST(req: NextRequest) {
  const lim = hitLimit(`ingest:${clientKey(req)}`, 30, 60_000);
  if (!lim.allowed) {
    return NextResponse.json(
      { error: "rate_limited", retryAfter: lim.retryAfterSec },
      { status: 429, headers: { "retry-after": String(lim.retryAfterSec) } },
    );
  }
  const len = Number(req.headers.get("content-length") ?? "0");
  if (Number.isFinite(len) && len > MAX_BODY_BYTES) {
    return NextResponse.json({ error: "payload_too_large" }, { status: 413 });
  }
  const raw = await req.text().catch(() => "");
  if (raw.length > MAX_BODY_BYTES) {
    return NextResponse.json({ error: "payload_too_large" }, { status: 413 });
  }
  let parsed: unknown = null;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return NextResponse.json({ error: "bad_json" }, { status: 400 });
  }
  const check = ingestSchema.safeParse(parsed);
  if (!check.success) {
    return NextResponse.json(badRequest(check.error), { status: 400 });
  }
  const body = check.data;
  const sessionId = body.sessionId;
  const data = body.data as any;

  const session = await prisma.session.findUnique({ where: { id: sessionId } });
  if (!session) return NextResponse.json({ error: "session_not_found" }, { status: 404 });

  let hash = deviceHash(data);
  let label = deviceLabel(data);
  let approximate = false;

  let existing = await prisma.device.findUnique({ where: { hash } });

  // مطابقة تقريبية: نفس الـIP + نفس النظام + نفس الشاشة + تشابه >= 80%
  if (!existing && session.ip) {
    const candidates = await prisma.device.findMany({
      where: { lastIp: session.ip },
      orderBy: { lastSeen: "desc" },
      take: 25,
    });
    for (const c of candidates) {
      const prev = await prisma.fingerprint.findFirst({
        where: { hash: c.hash },
        orderBy: { createdAt: "desc" },
      });
      if (!prev) continue;
      if (isSameDevice(data, prev.data, session.ip, c.lastIp)) {
        hash = c.hash;
        label = c.label ?? label;
        existing = c;
        approximate = true;
        break;
      }
    }
  }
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
      title: approximate ? "بصمة وصلت — تطابق تقريبي مع جهاز معروف" : "بصمة كاملة وصلت من المتصفح",
      detail: `${label} · ${available} واجهة متاحة · بصمة ${hash} · زيارة رقم ${device.visits}${approximate ? " · التطابق تقريبي (نفس الشبكة والنظام والشاشة وتشابه ≥ 80%)" : ""}`,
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
    deleteToken: deleteTokenFor(sessionId),
    hash,
    label,
    visits: device.visits,
    returning: device.visits > 1,
    approximate,
    ip: session.ip,
    country: session.country,
    city: session.city,
  });
}
