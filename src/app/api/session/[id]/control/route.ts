import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { isAuthed } from "@/lib/auth";
import { evaluateSession } from "@/lib/engine";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  if (!(await isAuthed())) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  const { id } = await params;
  const body = await req.json().catch(() => ({}));
  const action = body?.action as string;

  const session = await prisma.session.findUnique({ where: { id } });
  if (!session) return NextResponse.json({ error: "not_found" }, { status: 404 });

  if (action === "pause") {
    await prisma.session.update({ where: { id }, data: { status: "paused" } });
    await prisma.event.create({
      data: { sessionId: id, level: "warn", source: "dashboard", title: "الجلسة اتوقفت مؤقتًا" },
    });
  } else if (action === "resume" || action === "start") {
    await prisma.session.update({ where: { id }, data: { status: "running" } });
    await prisma.event.create({
      data: { sessionId: id, level: "info", source: "dashboard", title: "الجلسة شغالة" },
    });
  } else if (action === "advance") {
    await prisma.event.create({
      data: { sessionId: id, level: "info", source: "dashboard", title: "إعادة تقييم المراحل" },
    });
  } else if (action === "reset") {
    await prisma.session.delete({ where: { id } });
    const fresh = await prisma.session.create({
      data: {
        ip: session.ip,
        userAgent: session.userAgent,
        country: session.country,
        city: session.city,
        status: "running",
      },
    });
    await prisma.event.create({
      data: {
        sessionId: fresh.id,
        stageIndex: 1,
        level: "info",
        source: "dashboard",
        title: "إعادة تشغيل: جلسة جديدة",
      },
    });
    await evaluateSession(fresh.id);
    return NextResponse.json({ ok: true, sessionId: fresh.id });
  } else {
    return NextResponse.json({ error: "unknown_action" }, { status: 400 });
  }

  await evaluateSession(id);
  return NextResponse.json({ ok: true, sessionId: id });
}
