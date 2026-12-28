import { NextResponse } from "next/server";
import { listDevices } from "@/lib/devices";
import { isAuthed } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET() {
  if (!(await isAuthed())) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  const { devices, totalVisits } = await listDevices();
  return NextResponse.json({ devices, totalVisits });
}
