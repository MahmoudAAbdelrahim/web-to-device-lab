import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { evaluateSession } from "@/lib/engine";

export const dynamic = "force-dynamic";

const LABELS: Record<string, string> = {
  camera: "الكاميرا",
  microphone: "الميكروفون",
  geolocation: "الموقع",
};

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const sessionId = body?.sessionId as string | undefined;
  const name = body?.name as string | undefined;
  const state = body?.state as string | undefined;
  const detail = (body?.detail as string | undefined) ?? "";

  if (!sessionId || !name || !state) {
    return NextResponse.json({ error: "missing_fields" }, { status: 400 });
  }

  const session = await prisma.session.findUnique({ where: { id: sessionId } });
  if (!session) return NextResponse.json({ error: "session_not_found" }, { status: 404 });

  const label = LABELS[name] ?? name;
  const granted = state === "granted";

  await prisma.event.create({
    data: {
      sessionId,
      stageIndex: 4,
      level: granted ? "success" : "danger",
      source: "permission",
      title: granted ? `صلاحية ${label} — ممنوحة بموافقة المستخدم` : `صلاحية ${label} — رفض المستخدم`,
      detail: `الاسم: ${name} · الحالة اللي رجعها المتصفح: ${state}${detail ? ` · ${detail}` : ""}`,
      data: { name, state, detail, at: new Date().toISOString() },
    },
  });

  await evaluateSession(sessionId);

  return NextResponse.json({ ok: true, name, state });
}
