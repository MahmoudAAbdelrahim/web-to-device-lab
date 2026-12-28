import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { evaluateSession } from "@/lib/engine";
import { badRequest, permissionSchema } from "@/lib/schemas";

export const dynamic = "force-dynamic";

const LABELS: Record<string, string> = {
  camera: "الكاميرا",
  microphone: "الميكروفون",
  geolocation: "الموقع",
  clipboard: "الحافظة",
  notifications: "الإشعارات",
  bluetooth: "البلوتوث",
  usb: "USB",
  serial: "Serial",
  motion: "حساسات الحركة",
};

const PROTECTION: Record<string, string> = {
  camera: "موافقة صريحة لكل موقع + مؤشر استخدام + HTTPS إجباري",
  microphone: "موافقة صريحة لكل موقع + مؤشر استخدام + HTTPS إجباري",
  geolocation: "موافقة صريحة + HTTPS + إمكانية السؤال كل مرة",
  clipboard: "قراءة الحافظة محتاجة إيماءة مستخدم + موافقة",
  notifications: "موافقة صريحة + إمكانية السحب في أي وقت",
  bluetooth: "اختيار جهاز يدوي + HTTPS + إذن لكل جهاز",
  usb: "اختيار جهاز يدوي + HTTPS",
  serial: "اختيار منفذ يدوي + HTTPS",
  motion: "إذن على iOS + HTTPS",
};

export async function POST(req: NextRequest) {
  const raw = await req.json().catch(() => null);
  const check = permissionSchema.safeParse(raw);
  if (!check.success) return NextResponse.json(badRequest(check.error), { status: 400 });
  const body = check.data;
  const sessionId = body.sessionId;
  const name = body.name;
  const state = body.state;

  const session = await prisma.session.findUnique({ where: { id: sessionId } });
  if (!session) return NextResponse.json({ error: "not_found" }, { status: 404 });

  const label = LABELS[name] ?? name;
  const granted = state === "granted";
  const decision = body?.decision ?? (granted ? "accepted" : state === "denied" ? "rejected" : "not_asked");
  const result = body?.result ?? (granted ? "الصلاحية اتفتحت" : "الصلاحية مقفولة");
  const errorReason = body?.error ?? "";
  const browser = (body?.browser as string | undefined) ?? session.userAgent ?? "";
  const at = body.at ?? new Date().toISOString();
  const durationSec = typeof body.durationSec === "number" ? body.durationSec : null;
  const stored = body.stored === true;

  await prisma.event.create({
    data: {
      sessionId,
      stageIndex: 4,
      level: granted ? "success" : "danger",
      source: "permission",
      title: `${label}: ${granted ? "ممنوحة بموافقة المستخدم" : state === "unsupported" ? "غير مدعومة" : "مرفوضة"}`,
      detail: `${name} · ${state}${errorReason ? ` · ${errorReason}` : ""}`,
      data: {
        name,
        state,
        decision,
        result,
        error: errorReason,
        protection: PROTECTION[name] ?? "",
        browser,
        at,
        durationSec,
        stored,
      },
    },
  });

  await evaluateSession(sessionId);
  return NextResponse.json({ ok: true, name, state });
}
