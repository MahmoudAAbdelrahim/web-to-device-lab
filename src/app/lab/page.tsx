import Link from "next/link";
import { STAGES, STATE_LABEL } from "@/lib/stages";
import { BOUNDARIES } from "@/lib/fingerprint";

export const metadata = { title: "إيه ده؟ — Web-to-Device Lab" };

export default function LabPage() {
  return (
    <main className="min-h-screen bg-grid">
      <div className="glow min-h-screen">
        <div className="mx-auto max-w-4xl px-5 py-10">
          <Link href="/" className="text-xs text-slate-400 hover:text-white">← رجوع للموقع</Link>

          <h1 className="mt-6 text-3xl font-black leading-tight">
            إيه اللي موقع ويب يقدر يعرفه عن جهازك؟
            <span className="block text-lg font-normal text-slate-400">
              وفين بيتوقف بالظبط — من غير أي صلاحية
            </span>
          </h1>

          <p className="mt-5 leading-relaxed text-slate-300">
            المشروع ده بيشرح سلسلة <span className="text-cyan-300">Web-to-Device Attack</span>:
            الهجوم اللي بيبدأ بزيارة موقع. الموقع هنا مش بيسرق حاجة — بالعكس، بيعرض على الشاشة
            كل معلومة بيجمعها عنك، وكل حد أمني بيمنعه من إنه يكمل.
          </p>

          <div className="mt-6 grid gap-3 sm:grid-cols-3">
            {[
              { t: "بدون صلاحيات", d: "مفيش كاميرا، مفيش موقع، مفيش ملفات. كل اللي تحت من بيانات عامة المتصفح بيسمح بها." },
              { t: "بدون تنفيذ", d: "مفيش تطبيق، مفيش كود أصلي. الصفحة بتشتغل جوه صندوق رمل معزول." },
              { t: "بدون طرف تالت", d: "البيانات بتروح لداشبورد المشروع بس، والجهاز جهازك انت." },
            ].map((c) => (
              <div key={c.t} className="card p-4">
                <div className="text-sm font-bold text-cyan-300">{c.t}</div>
                <p className="mt-2 text-[12px] leading-relaxed text-slate-400">{c.d}</p>
              </div>
            ))}
          </div>

          <h2 className="mt-10 text-xl font-bold">العشر مراحل</h2>
          <div className="mt-4 space-y-2">
            {STAGES.map((s) => (
              <div key={s.index} className="flex gap-3 rounded-xl border border-white/8 bg-white/[0.02] p-3">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-black/40 text-[11px] font-bold text-slate-400">
                  {String(s.index).padStart(2, "0")}
                </div>
                <div>
                  <div className="text-[13px] font-bold text-slate-100">{s.title}</div>
                  <div className="text-[11px] text-slate-400">{s.subtitle}</div>
                  <div className="mt-1 text-[11px] text-rose-300/80">الحد: {s.boundary}</div>
                </div>
              </div>
            ))}
          </div>

          <h2 className="mt-10 text-xl font-bold">اللي المتصفح بيرفضه</h2>
          <div className="mt-4 grid gap-2 sm:grid-cols-2">
            {BOUNDARIES.map((b) => (
              <div key={b.key} className="rounded-xl border border-white/8 bg-white/[0.02] p-3">
                <div className="text-[12px] font-bold text-slate-200">✕ {b.title}</div>
                <p className="mt-1 text-[11px] leading-relaxed text-slate-500">{b.reason}</p>
              </div>
            ))}
          </div>

          <h2 className="mt-10 text-xl font-bold">إزاي تشوفها بنفسك</h2>
          <ol className="mt-3 space-y-2 text-[13px] text-slate-300">
            <li>1. افتح الموقع ده من موبايلك.</li>
            <li>2. اضغط زر «الموقع شايف عنك إيه؟» في تحت الشمال.</li>
            <li>3. افتح <Link href="/dashboard" className="text-cyan-300 underline">الداشبورد</Link> من اللابتوب — هتشوف نفس الجلسة بتتحدّث لحظيًا.</li>
            <li>4. اعمل تحديث للصفحة أو اقفلها وافتحها تاني — الداشبورد هيعرف إنه نفس الجهاز من البصمة، من غير كوكيز.</li>
          </ol>

          <div className="mt-10 rounded-2xl border border-amber-400/25 bg-amber-400/[0.06] p-4 text-[12px] leading-relaxed text-amber-100/90">
            <strong className="text-amber-200">حدود المشروع:</strong> مفيش استغلال ثغرات، مفيش برمجيات
            خبيثة، مفيش سيرفر تحكم، ومفيش أي جهاز غير الجهاز اللي انت فاتح منه الصفحة بنفسك.
            المشروع تعليمي بالكامل، وكل حاجة بيعملها الموقع معروضة على الشاشة.
          </div>

          <div className="mt-8 flex gap-3">
            <Link href="/dashboard" className="rounded-xl bg-gradient-to-l from-cyan-400 to-indigo-500 px-5 py-2.5 text-sm font-bold text-slate-950">
              الداشبورد
            </Link>
            <Link href="/runbook" className="rounded-xl border border-white/15 px-5 py-2.5 text-sm text-slate-200">
              دليل العرض
            </Link>
          </div>
        </div>
      </div>
    </main>
  );
}
