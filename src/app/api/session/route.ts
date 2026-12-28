import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { evaluateSession } from "@/lib/engine";
import { isAuthed } from "@/lib/auth";
import { hitLimit } from "@/lib/ratelimit";

export const dynamic = "force-dynamic";

function clientIp(req: NextRequest): string {
  const fwd = req.headers.get("x-forwarded-for");
  if (fwd) return fwd.split(",")[0].trim();
  return req.headers.get("x-real-ip") ?? "غير معروف";
}

export async function POST(req: NextRequest) {
  const lim = hitLimit(`session:${clientIp(req)}`, 30, 60_000);
  if (!lim.allowed) {
    return NextResponse.json(
      { error: "rate_limited", retryAfter: lim.retryAfterSec },
      { status: 429, headers: { "retry-after": String(lim.retryAfterSec) } },
    );
  }

  const ip = clientIp(req);
  const ua = req.headers.get("user-agent") ?? "";
  const country = req.headers.get("x-vercel-ip-country") ?? null;
  const city = req.headers.get("x-vercel-ip-city")
    ? decodeURIComponent(req.headers.get("x-vercel-ip-city") as string)
    : null;

  const session = await prisma.session.create({
    data: { ip, userAgent: ua, country, city, status: "running" },
  });

  await prisma.event.create({
    data: {
      sessionId: session.id,
      stageIndex: 1,
      level: "info",
      source: "web",
      title: "جلسة جديدة: الصفحة اتفتحت",
      detail: `${ip} · ${ua.slice(0, 80)}`,
    },
  });

  await evaluateSession(session.id);

  return NextResponse.json({ id: session.id });
}

export async function GET() {
  if (!(await isAuthed())) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  const sessions = await prisma.session.findMany({
    orderBy: { createdAt: "desc" },
    take: 20,
    include: { _count: { select: { events: true } } },
  });
  return NextResponse.json({
    sessions: sessions.map((s) => ({
      id: s.id,
      createdAt: s.createdAt,
      status: s.status,
      currentStage: s.currentStage,
      label: s.label,
      ip: s.ip,
      deviceHash: s.deviceHash,
      events: s._count.events,
    })),
  });
}
