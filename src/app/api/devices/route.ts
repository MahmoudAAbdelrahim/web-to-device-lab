import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { isAuthed } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET() {
  if (!(await isAuthed())) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  const devices = await prisma.device.findMany({
    orderBy: { lastSeen: "desc" },
    take: 20,
  });
  return NextResponse.json({ devices });
}
