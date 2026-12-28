import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { isAuthed } from "@/lib/auth";
import { verifyDeleteToken } from "@/lib/session-token";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  const authed = await isAuthed();
  const token = req.headers.get("x-session-token") ?? "";
  if (!authed && !verifyDeleteToken(id, token)) {
    return NextResponse.json({ ok: false, error: "unauthorized" }, { status: 401 });
  }

  const session = await prisma.session.findUnique({ where: { id } });
  if (!session) return NextResponse.json({ ok: true, deleted: false });

  await prisma.session.delete({ where: { id } });
  return NextResponse.json({ ok: true, deleted: true });
}
