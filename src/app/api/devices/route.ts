import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function GET() {
  const devices = await prisma.device.findMany({
    orderBy: { lastSeen: "desc" },
    take: 20,
  });
  return NextResponse.json({ devices });
}
