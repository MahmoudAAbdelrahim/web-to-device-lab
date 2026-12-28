import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { badRequest, networkTestSchema } from "@/lib/schemas";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  const raw = await req.json().catch(() => null);
  const check = networkTestSchema.safeParse(raw);
  if (!check.success) return NextResponse.json(badRequest(check.error), { status: 400 });
  const body = check.data;
  const sessionId = body.sessionId;

  const session = await prisma.session.findUnique({ where: { id: sessionId } });
  if (!session) return NextResponse.json({ error: "not_found" }, { status: 404 });

  const results = (body?.results ?? {}) as any;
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
