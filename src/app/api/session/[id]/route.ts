import { NextRequest, NextResponse } from "next/server";
import { getSnapshot } from "@/lib/snapshot";
import { isAuthed } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  if (!(await isAuthed())) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  const { id } = await params;
  const snapshot = await getSnapshot(id);
  if (!snapshot) return NextResponse.json({ error: "not_found" }, { status: 404 });
  return NextResponse.json(snapshot);
}
