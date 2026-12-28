import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { evaluateSession } from "@/lib/engine";
import { badRequest, str, run } from "@/lib/schemas";
import { isAuthed } from "@/lib/auth";

export const dynamic = "force-dynamic";

const DEMOS: Record<string, string> = {
  stored_xss: "Stored XSS ← سرقة جلسة ← استيلاء على الحساب",
  clickjacking: "Clickjacking متسلسل — إطار شفاف",
  csrf: "CSRF — طلب بجلسة الضحية",
  dns_rebinding: "DNS Rebinding — وصول لخدمة محلية",
  ui_redressing: "UI Redressing — نافذة صلاحية مزيفة",
};

export async function POST(req: NextRequest) {
  if (!(await isAuthed())) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  const raw = await req.json().catch(() => null);
  const check = run<{ demo: string; result: string; notes?: string; sessionId?: string }>(
    { demo: str(3, 64), result: str(2, 400), notes: str(0, 1000), sessionId: str(6, 64) },
    raw,
  );
  if (!check.success) return NextResponse.json(badRequest(check.error), { status: 400 });
  const body = check.data;

  let sessionId = body.sessionId;
  if (!sessionId) {
    const latest = await prisma.session.findFirst({ orderBy: { createdAt: "desc" }, select: { id: true } });
    if (!latest) return NextResponse.json({ error: "no_session" }, { status: 404 });
    sessionId = latest.id;
  }

  const session = await prisma.session.findUnique({ where: { id: sessionId } });
  if (!session) return NextResponse.json({ error: "not_found" }, { status: 404 });

  const title = DEMOS[body.demo] ?? body.demo;
  await prisma.event.create({
    data: {
      sessionId,
      stageIndex: 8,
      level: "warning",
      source: "attack",
      title: `${title}: ${body.result.slice(0, 120)}`,
      detail: body.notes || body.result,
      data: { demo: body.demo, result: body.result, notes: body.notes ?? "", at: new Date().toISOString() },
    },
  });

  await evaluateSession(sessionId);
  return NextResponse.json({ ok: true, sessionId });
}
