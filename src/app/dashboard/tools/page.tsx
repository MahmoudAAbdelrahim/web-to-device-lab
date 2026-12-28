import Link from "next/link";
import LoginForm from "@/components/LoginForm";
import { isAuthed } from "@/lib/auth";
import data from "@/data/tools.json";

export const dynamic = "force-dynamic";

type Tool = {
  name: string;
  layer: string;
  purpose: string;
  install: string;
  commands: { cmd: string; note: string }[];
  exercise: string;
  record: string;
  interpret: string;
  legal: string;
};

const tools = data.tools as Tool[];

const layerColor: Record<string, string> = {
  "Browser Security": "text-cyan-300 border-cyan-400/30 bg-cyan-400/5",
  "Browser Download": "text-amber-300 border-amber-400/30 bg-amber-400/5",
  "OS Security": "text-emerald-300 border-emerald-400/30 bg-emerald-400/5",
  "Network Security": "text-fuchsia-300 border-fuchsia-400/30 bg-fuchsia-400/5",
};

export default async function ToolsPage() {
  if (!(await isAuthed())) return <LoginForm />;

  return (
    <main className="min-h-screen bg-grid">
      <div className="glow min-h-screen">
        <div className="mx-auto max-w-5xl px-5 py-6">
          <header className="mb-6">
            <Link href="/dashboard" className="text-[11px] text-slate-400 hover:text-white">← الداشبورد</Link>
            <h1 className="mt-1 text-xl font-black">دليل الأدوات العملي</h1>
            <p className="mt-1 max-w-3xl text-[11.5px] leading-relaxed text-slate-400">
              {tools.length} أداة: تنزيل وتشغيل على ويندوز خطوة بخطوة، الأوامر الفعلية للنسخ واللزق، تمرين محدد على
              هدف المختبر، إيه اللي يتسجل، تفسير النتيجة، وربطها بطبقة من الطبقات الأربع.
            </p>
            <div className="mt-3 rounded-xl border border-amber-400/25 bg-amber-400/[0.06] p-3 text-[11px] leading-relaxed text-amber-100/90">
              كل الأوامر هنا موجّهة لأهداف المختبر المحلية بس (127.0.0.1 أو شبكة Docker المعزولة
              <span className="font-mono"> internal: true</span>). أي استخدام على هدف مش بتاعك بدون تصريح مكتوب
              مخالف للقانون المصري 175/2018.
            </div>
          </header>

          <nav className="mb-5 flex flex-wrap gap-1.5">
            {tools.map((t) => (
              <a
                key={t.name}
                href={`#${t.name.replace(/[^a-zA-Z0-9]/g, "-")}`}
                className="rounded-lg border border-white/10 px-2 py-1 text-[10px] text-slate-400 hover:border-cyan-400/40 hover:text-white"
              >
                {t.name}
              </a>
            ))}
          </nav>

          <div className="space-y-3">
            {tools.map((t) => (
              <article key={t.name} id={t.name.replace(/[^a-zA-Z0-9]/g, "-")} className="card scroll-mt-4 p-4">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <h2 className="text-[14px] font-black text-slate-100">{t.name}</h2>
                    <p className="mt-0.5 text-[11.5px] text-slate-400">{t.purpose}</p>
                  </div>
                  <span className={`shrink-0 rounded-md border px-2 py-0.5 text-[9.5px] font-bold ${layerColor[t.layer] ?? "border-white/10 text-slate-300"}`}>
                    {t.layer}
                  </span>
                </div>

                <div className="mt-3 grid gap-3 lg:grid-cols-2">
                  <div className="rounded-lg border border-white/10 bg-white/[0.02] p-2.5">
                    <div className="text-[10px] font-bold text-slate-500">التنزيل والتشغيل (ويندوز)</div>
                    <p className="mt-1 text-[11.5px] leading-relaxed text-slate-300">{t.install}</p>
                  </div>
                  <div className="rounded-lg border border-white/10 bg-white/[0.02] p-2.5">
                    <div className="text-[10px] font-bold text-slate-500">الأوامر</div>
                    <div className="mt-1 space-y-1.5">
                      {t.commands.map((c) => (
                        <div key={c.cmd}>
                          <pre dir="ltr" className="overflow-x-auto rounded-md bg-black/40 px-2 py-1.5 text-left text-[10.5px] text-cyan-200">{c.cmd}</pre>
                          <div className="mt-0.5 text-[10px] text-slate-500">{c.note}</div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="mt-3 rounded-lg border border-sky-400/20 bg-sky-400/5 p-2.5">
                  <div className="text-[10px] font-bold text-sky-300">التمرين العملي على المختبر</div>
                  <p className="mt-1 text-[11.5px] leading-relaxed text-slate-300">{t.exercise}</p>
                </div>

                <div className="mt-2 grid gap-2 sm:grid-cols-3">
                  <div className="rounded-lg border border-white/10 bg-white/[0.02] p-2">
                    <div className="text-[9.5px] font-bold text-slate-500">إيه اللي يتسجل</div>
                    <p className="mt-1 text-[10.5px] leading-relaxed text-slate-400">{t.record}</p>
                  </div>
                  <div className="rounded-lg border border-white/10 bg-white/[0.02] p-2">
                    <div className="text-[9.5px] font-bold text-slate-500">تفسير النتيجة</div>
                    <p className="mt-1 text-[10.5px] leading-relaxed text-slate-400">{t.interpret}</p>
                  </div>
                  <div className="rounded-lg border border-rose-400/20 bg-rose-400/5 p-2">
                    <div className="text-[9.5px] font-bold text-rose-300">الحد الأخلاقي والقانوني</div>
                    <p className="mt-1 text-[10.5px] leading-relaxed text-slate-400">{t.legal}</p>
                  </div>
                </div>
              </article>
            ))}
          </div>

          <footer className="mt-6 rounded-xl border border-white/10 bg-white/[0.02] p-4 text-[10.5px] leading-relaxed text-slate-500">
            نفس المحتوى بالنص الكامل في <span className="font-mono text-slate-300">docs/TOOLS.md</span>، وجدول
            «الأداة ← الهدف ← الأمر ← النتيجة» في <span className="font-mono text-slate-300">lab/README.md</span>.
          </footer>
        </div>
      </div>
    </main>
  );
}
