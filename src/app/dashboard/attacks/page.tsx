import Link from "next/link";
import LoginForm from "@/components/LoginForm";
import AttacksDemo from "@/components/AttacksDemo";
import { isAuthed } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export default async function AttacksPage() {
  if (!(await isAuthed())) return <LoginForm />;

  const rows = await prisma.session.findMany({
    orderBy: { createdAt: "desc" },
    take: 12,
    select: { id: true, createdAt: true, userAgent: true, ip: true },
  });

  const sessions = rows.map((s) => ({
    id: s.id,
    createdAt: s.createdAt.toISOString(),
    label: `${s.createdAt.toLocaleString("ar-EG", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit", hour12: false })} · ${(s.userAgent ?? "").includes("iPhone") ? "iPhone" : (s.userAgent ?? "").includes("Android") ? "Android" : "كمبيوتر"}`,
  }));

  return (
    <main className="min-h-screen bg-grid">
      <div className="glow min-h-screen">
        <div className="mx-auto max-w-5xl px-5 py-6">
          <header className="mb-5">
            <Link href="/dashboard" className="text-[11px] text-slate-400 hover:text-white">← الداشبورد</Link>
            <h1 className="mt-1 text-xl font-black">ديموهات الهجوم — على أهداف المختبر بس</h1>
            <p className="mt-1 max-w-3xl text-[11.5px] leading-relaxed text-slate-400">
              أربع ديموهات حقيقية، كلها موجّهة لأهداف المختبر المحلية. مفيش أي هدف خارجي، ومفيش أي تغيير على بيانات
              حقيقية. كل ديمو فيه زرار «سجّل النتيجة» بيخزّن المحاولة في قاعدة البيانات وتظهر في تقرير الجلسة.
            </p>
            <div className="mt-3 rounded-xl border border-rose-400/25 bg-rose-400/[0.06] p-3 text-[11px] leading-relaxed text-rose-100/90">
              مهم للعرض: Clickjacking وCSRF بيعملوا أفعال في موقع تاني من غير علم المستخدم — لكنهم مش بيمنحوا صلاحيات.
              نافذة صلاحية المتصفح مش بتتقبل التأطير، وبتتطلب تفاعل حقيقي على النافذة نفسها.
            </div>
          </header>

          <AttacksDemo sessions={sessions} />
        </div>
      </div>
    </main>
  );
}
