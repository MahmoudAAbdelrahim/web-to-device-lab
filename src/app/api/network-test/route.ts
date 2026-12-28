import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const sessionId = body?.sessionId as string | undefined;
  if (!sessionId) return NextResponse.json({ error: "bad_request" }, { status: 400 });

  const session = await prisma.session.findUnique({ where: { id: sessionId } });
  if (!session) return NextResponse.json({ error: "not_found" }, { status: 404 });

  const results = body?.results ?? {};
  await prisma.event.create({
    data: {
      sessionId,
      stageIndex: 7,
      level: "info",
      source: "network",
      title: "اختبار وحدة الشبكة",
      detail: `WebRTC: ${results?.webrtc?.candidates ?? 0} مرشح · mDNS: ${results?.webrtc?.mdns ?? 0} · محاولات محلية مرفوضة: ${results?.pna?.blocked ?? 0}`,
      data: results,
    },
  });

  return NextResponse.json({ ok: true });
}
