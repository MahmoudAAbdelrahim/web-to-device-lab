import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function GET() {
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
