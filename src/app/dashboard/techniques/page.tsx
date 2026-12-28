import Link from "next/link";
import LoginForm from "@/components/LoginForm";
import { isAuthed } from "@/lib/auth";
import data from "@/data/techniques.json";

export const dynamic = "force-dynamic";

type Technique = {
  id: string;
  category: string;
  name: string;
  nameAr: string;
  definition: string;
  mechanism: string;
  conditions: string;
  threatModel: string;
  reference: string;
  detect: string;
  prevent: string;
};

const techniques = data.techniques as Technique[];
const layers = data.layers as { name: string; desc: string }[];

const categories = Array.from(new Set(techniques.map((t) => t.category)));

const catColor: Record<string, string> = {
  "الصلاحيات": "text-cyan-300 border-cyan-400/30 bg-cyan-400/5",
  "التنزيل": "text-amber-300 border-amber-400/30 bg-amber-400/5",
  "الشبكة": "text-fuchsia-300 border-fuchsia-400/30 bg-fuchsia-400/5",
};

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="mt-2.5">
      <div className="text-[10px] font-bold tracking-wide text-slate-500">{label}</div>
      <p className="mt-0.5 text-[12px] leading-relaxed text-slate-300">{children}</p>
    </div>
  );
}

export default async function TechniquesPage() {
  if (!(await isAuthed())) return <LoginForm />;

  return (
    <main className="min-h-screen bg-grid">
      <div className="glow min-h-screen">
        <div className="mx-auto max-w-6xl px-5 py-6">
          <header className="mb-6">
            <Link href="/dashboard" className="text-[11px] text-slate-400 hover:text-white">← الداشبورد</Link>
            <h1 className="mt-1 text-xl font-black">مرجع التقنيات — Web-to-Device</h1>
            <p className="mt-1 max-w-3xl text-[11.5px] leading-relaxed text-slate-400">
              {techniques.length} تقنية، كل واحدة بتعريف وطريقة عمل وشروط استغلال ونموذج تهديد ومرجع حقيقي (CVE/CWE)
              وطرق كشف ومنع. الصفحة دي مرجع تعليمي وتحليلي فقط: <span className="text-amber-300">مفيش فيها كود استغلال
              ولا خطوات تنفيذ</span> — بتوثّق إيه اللي المتصفح بيسمح بيه وإيه اللي بيرفضه.
            </p>
          </header>

          {/* الطبقات الأربع */}
          <section className="card mb-6 p-4">
            <div className="mb-3 text-[11px] font-bold text-slate-400">نموذج الطبقات الأربع</div>
            <div className="grid gap-2 sm:grid-cols-4">
              {layers.map((l, i) => (
                <div key={l.name} className="rounded-xl border border-white/10 bg-white/[0.02] p-3">
                  <div className="flex items-center gap-2">
                    <span className="grid h-5 w-5 place-items-center rounded-md bg-cyan-400/10 text-[10px] font-black text-cyan-300">
                      {i + 1}
                    </span>
                    <span className="text-[11.5px] font-bold text-slate-200">{l.name}</span>
                  </div>
                  <p className="mt-1.5 text-[10.5px] leading-relaxed text-slate-500">{l.desc}</p>
                </div>
              ))}
            </div>
            <p className="mt-3 text-[10.5px] leading-relaxed text-slate-500">
              كل تقنية ليها نموذج تهديد مستقل: اللي بيتكسر في طبقة مش بالضرورة بيتكسر في اللي بعدها. المتصفح بيمنع
              أغلب الطبقة الأولى، ونظام التشغيل بيمنع أغلب التالتة، والشبكة بتحدد الرابعة.
            </p>
          </section>

          {/* فهرس */}
          <nav className="mb-6 flex flex-wrap gap-1.5">
            {categories.map((c) => (
              <span
                key={c}
                className={`rounded-lg border px-2.5 py-1 text-[10.5px] font-bold ${catColor[c] ?? "text-slate-300 border-white/10"}`}
              >
                {c} ({techniques.filter((t) => t.category === c).length})
              </span>
            ))}
            {techniques.map((t) => (
              <a
                key={t.id}
                href={`#${t.id}`}
                className="rounded-lg border border-white/10 px-2 py-1 text-[10px] text-slate-400 hover:border-cyan-400/40 hover:text-white"
              >
                {t.name}
              </a>
            ))}
          </nav>

          <div className="grid gap-3 lg:grid-cols-2">
            {techniques.map((t) => (
              <article key={t.id} id={t.id} className="card scroll-mt-4 p-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h2 className="text-[13.5px] font-black text-slate-100">{t.name}</h2>
                    <div className="text-[10.5px] text-slate-500">{t.nameAr}</div>
                  </div>
                  <span
                    className={`shrink-0 rounded-md border px-2 py-0.5 text-[9.5px] font-bold ${catColor[t.category] ?? "text-slate-300 border-white/10"}`}
                  >
                    {t.category}
                  </span>
                </div>

                <p className="mt-2.5 text-[12px] leading-relaxed text-slate-300">{t.definition}</p>

                <Field label="طريقة العمل">{t.mechanism}</Field>
                <Field label="شروط الاستغلال">{t.conditions}</Field>
                <Field label="نموذج التهديد">{t.threatModel}</Field>

                <div className="mt-2.5 rounded-lg border border-white/10 bg-white/[0.03] px-2.5 py-1.5">
                  <span className="text-[9.5px] font-bold text-slate-500">مرجع: </span>
                  <span className="text-[11px] font-mono text-cyan-300/90">{t.reference}</span>
                </div>

                <div className="mt-2.5 grid gap-2 sm:grid-cols-2">
                  <div className="rounded-lg border border-emerald-400/20 bg-emerald-400/5 p-2.5">
                    <div className="text-[9.5px] font-bold text-emerald-300">الكشف</div>
                    <p className="mt-1 text-[11px] leading-relaxed text-slate-300">{t.detect}</p>
                  </div>
                  <div className="rounded-lg border border-sky-400/20 bg-sky-400/5 p-2.5">
                    <div className="text-[9.5px] font-bold text-sky-300">المنع</div>
                    <p className="mt-1 text-[11px] leading-relaxed text-slate-300">{t.prevent}</p>
                  </div>
                </div>
              </article>
            ))}
          </div>

          <footer className="mt-6 rounded-xl border border-white/10 bg-white/[0.02] p-4 text-[10.5px] leading-relaxed text-slate-500">
            المرجع الكامل بالنص موجود كمان في <span className="font-mono text-slate-300">docs/TECHNIQUES.md</span> جوه
            المستودع. كل CVEs المذكورة حقيقية ومعلنة، والمراجع بتاعة CWE من تصنيف MITRE. المشروع نفسه مش بينفّذ أي تقنية
            من دول: بيوثّق إيه اللي المتصفح بيكشفه وإيه اللي بيرفضه.
          </footer>
        </div>
      </div>
    </main>
  );
}
