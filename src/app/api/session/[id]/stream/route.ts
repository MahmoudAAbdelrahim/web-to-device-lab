import { NextRequest } from "next/server";
import { getSnapshot } from "@/lib/snapshot";
import { isAuthed } from "@/lib/auth";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  if (!(await isAuthed())) {
    return new Response("unauthorized", { status: 401 });
  }
  const { id } = await params;
  const encoder = new TextEncoder();
  let closed = false;

  const stream = new ReadableStream({
    async start(controller) {
      let last = "";
      const push = async () => {
        if (closed) return;
        try {
          const snap = await getSnapshot(id);
          if (!snap) {
            controller.enqueue(encoder.encode(`event: gone\ndata: {}\n\n`));
            return;
          }
          const json = JSON.stringify(snap);
          if (json !== last) {
            last = json;
            controller.enqueue(encoder.encode(`data: ${json}\n\n`));
          } else {
            controller.enqueue(encoder.encode(`: ping\n\n`));
          }
        } catch {
          // ignore transient errors, keep the stream alive
        }
      };
      controller.enqueue(encoder.encode(`retry: 1500\n\n`));
      await push();
      const timer = setInterval(push, 1200);
      setTimeout(() => {
        clearInterval(timer);
        closed = true;
        try {
          controller.close();
        } catch {}
      }, 50000);
    },
    cancel() {
      closed = true;
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
      "X-Accel-Buffering": "no",
    },
  });
}
