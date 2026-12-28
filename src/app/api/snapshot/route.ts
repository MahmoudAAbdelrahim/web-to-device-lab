import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { evaluateSession } from "@/lib/engine";
import { badRequest, run, str } from "@/lib/schemas";
import { clientKey, hitLimit } from "@/lib/ratelimit";

export const dynamic = "force-dynamic";

const MAX_IMAGE_CHARS = 400_000; // ~300KB بعد فك base64

export async function POST(req: NextRequest) {
  const lim = hitLimit(`snapshot:${clientKey(req)}`, 10, 60_000);
  if (!lim.allowed) {
    return NextResponse.json(
      { error: "rate_limited", retryAfter: lim.retryAfterSec },
      { status: 429, headers: { "retry-after": String(lim.retryAfterSec) } },
    );
  }

  const raw = await req.json().catch(() => null);
  const check = run<{ sessionId: string; image: string; at?: string }>(
    { sessionId: str(6, 64), image: str(50, MAX_IMAGE_CHARS), at: str(0, 40) },
    raw,
  );
  if (!check.success) return NextResponse.json(badRequest(check.error), { status: 400 });
  const body = check.data;

  if (!body.image.startsWith("data:image/jpeg;base64,") && !body.image.startsWith("data:image/png;base64,")) {
    return NextResponse.json({ error: "bad_image" }, { status: 400 });
  }

  const session = await prisma.session.findUnique({ where: { id: body.sessionId } });
  if (!session) return NextResponse.json({ error: "not_found" }, { status: 404 });

  const at = body.at ?? new Date().toISOString();
  await prisma.event.create({
    data: {
      sessionId: body.sessionId,
      stageIndex: 4,
      level: "info",
      source: "snapshot",
      title: "صورة التقطها المستخدم بنفسه",
      detail: `التقاط يدوي بضغطة المستخدم · ${at} · مفيش التقاط تلقائي ومفيش التقاط خفي`,
      data: { image: body.image, at, userInitiated: true, automatic: false },
    },
  });

  await evaluateSession(body.sessionId);
  return NextResponse.json({ ok: true, at });
}
