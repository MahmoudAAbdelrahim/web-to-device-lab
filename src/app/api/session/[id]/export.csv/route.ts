import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { isAuthed } from "@/lib/auth";

export const dynamic = "force-dynamic";

function esc(v: unknown): string {
  const s = v === null || v === undefined ? "" : String(v);
  return `"${s.replace(/"/g, '""')}"`;
}

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  if (!(await isAuthed())) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const { id } = await params;

  const session = await prisma.session.findUnique({
    where: { id },
    include: { stages: { orderBy: { index: "asc" } }, events: { orderBy: { ts: "asc" } }, fingerprints: { orderBy: { createdAt: "desc" }, take: 1 } },
  });
  if (!session) return NextResponse.json({ error: "not_found" }, { status: 404 });

  const lines: string[] = [];
  lines.push(["section", "key", "value"].map(esc).join(","));
  lines.push(["session", "id", session.id].map(esc).join(","));
  lines.push(["session", "created_at", session.createdAt.toISOString()].map(esc).join(","));
  lines.push(["session", "ip", session.ip ?? ""].map(esc).join(","));
  lines.push(["session", "user_agent", session.userAgent ?? ""].map(esc).join(","));
  lines.push(["session", "device_hash", session.deviceHash ?? ""].map(esc).join(","));
  lines.push(["session", "device_label", session.label ?? ""].map(esc).join(","));

  for (const st of session.stages) {
    lines.push(["stage", `stage_${st.index}_${st.state}`, ((st.evidence as string[]) ?? []).join(" | ")].map(esc).join(","));
  }

  const fp = session.fingerprints[0]?.data as any;
  if (fp) {
    lines.push(["fingerprint", "model", fp?.uaData?.highEntropy?.model ?? ""].map(esc).join(","));
    lines.push(["fingerprint", "platform_version", fp?.uaData?.highEntropy?.platformVersion ?? ""].map(esc).join(","));
    lines.push(["fingerprint", "canvas", fp?.canvas?.hash ?? ""].map(esc).join(","));
    lines.push(["fingerprint", "webgl", fp?.webgl?.unmaskedRenderer ?? fp?.webgl?.renderer ?? ""].map(esc).join(","));
    lines.push(["fingerprint", "audio", fp?.audio?.hash ?? ""].map(esc).join(","));
    lines.push(["fingerprint", "fonts", fp?.fonts?.count ?? ""].map(esc).join(","));
    lines.push(["fingerprint", "screen", `${fp?.screen?.width}x${fp?.screen?.height}@${fp?.screen?.dpr}`].map(esc).join(","));
  }

  lines.push(["event", "ts", "source", "stage", "level", "title", "detail"].map(esc).join(","));
  for (const e of session.events) {
    lines.push([e.ts.toISOString(), e.source, e.stageIndex ?? "", e.level, e.title, e.detail ?? ""].map(esc).join(","));
  }

  return new NextResponse("\uFEFF" + lines.join("\n"), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="session-${id}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
