import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { evaluateSession } from "@/lib/engine";
import { badRequest, downloadTestSchema } from "@/lib/schemas";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  const raw = await req.json().catch(() => null);
  const check = downloadTestSchema.safeParse(raw);
  if (!check.success) return NextResponse.json(badRequest(check.error), { status: 400 });
  const body = check.data;
  const sessionId = body.sessionId;

  const session = await prisma.session.findUnique({ where: { id: sessionId } });
  if (!session) return NextResponse.json({ error: "not_found" }, { status: 404 });

  const record = {
    started: !!body?.started,
    filename: String(body?.filename ?? "web-to-device-lab-demo.txt"),
    mime: String(body?.mime ?? "text/plain"),
    bytes: Number(body?.bytes ?? 0),
    source: String(body?.source ?? "/api/demo-file"),
    at: String(body?.at ?? new Date().toISOString()),
    requiredInteraction: true,
    saved: String(body?.saved ?? "unknown"),
    opened: String(body?.opened ?? "no"),
    browser: session.userAgent ?? "",
  };

  await prisma.event.create({
    data: {
      sessionId,
      stageIndex: 5,
      level: record.started ? "success" : "warn",
      source: "download",
      title: record.started ? "اختبار تنزيل بدأه المستخدم" : "اختبار تنزيل — مابدأش",
      detail: `${record.filename} · ${record.bytes} بايت · ${record.mime} · ${new Date(record.at).toLocaleTimeString("ar-EG", { hour12: false })}`,
      data: record,
    },
  });

  await evaluateSession(sessionId);
  return NextResponse.json({ ok: true, record });
}
