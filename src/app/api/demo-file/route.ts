import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { evaluateSession } from "@/lib/engine";

export const dynamic = "force-dynamic";

const FILENAME = "web-to-device-lab-demo.txt";

function buildFile(): string {
  return [
    "Web-to-Device Attack — Demo File",
    "=================================",
    "",
    "المشروع: Web-to-Device Attack — فهم سلسلة الهجمات من الموقع إلى الجهاز.",
    "الجهة: مشروع جامعي / معمل تدريبي.",
    "",
    "الملف ده مش برنامج ومش بيتنفذ. هو ملف نصي عادي، واتنزّل من الموقع",
    "عشان نوضّح الفرق بين:",
    "  1. إن الموقع يقدر يطلب تنزيل ملف  (ممكن)",
    "  2. إن الملف يتثبت على الجهاز        (محتاج موافقة المستخدم)",
    "  3. إن الملف يتنفذ                   (محتاج فتحه بنفسك)",
    "",
    "المتصفح بيعرض كل تنزيل في شريط التنزيلات. مفيش أي محاولة لإخفائه.",
    "",
    "اللي اتجمع من المتصفح في الجلسة دي متاح على الداشبورد، وكل حاجة",
    "معروضة على الشاشة: البصمة، خريطة سطح الهجوم، والحدود الأمنية.",
    "",
    "This is a plain text file created for an educational demo.",
    "Nothing is executed, installed, or hidden.",
    "",
    `Generated: ${new Date().toISOString()}`,
    "",
  ].join("\n");
}

export async function GET(req: NextRequest) {
  const sessionId = req.nextUrl.searchParams.get("session");
  const content = buildFile();
  const bytes = Buffer.byteLength(content, "utf8");

  if (sessionId) {
    const session = await prisma.session.findUnique({ where: { id: sessionId } });
    if (session) {
      await prisma.event.create({
        data: {
          sessionId,
          stageIndex: 5,
          level: "success",
          source: "download",
          title: "تنزيل ملف: اتنفذ من الصفحة نفسها",
          detail: `${FILENAME} · ${bytes} بايت · ${new Date().toLocaleTimeString("ar-EG", { hour12: false })} · ظاهر في شريط التنزيلات`,
          data: { filename: FILENAME, bytes, at: new Date().toISOString() },
        },
      });
      await evaluateSession(sessionId);
    }
  }

  return new NextResponse(content, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Content-Disposition": `attachment; filename="${FILENAME}"`,
      "Content-Length": String(bytes),
      "Cache-Control": "no-store",
    },
  });
}
