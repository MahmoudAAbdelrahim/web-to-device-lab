import Link from "next/link";
import SiteClient from "@/components/SiteClient";

const products = [
  { name: "سماعات لاسلكية Pro", price: "2,450", tag: "الأكثر مبيعًا", from: "#0ea5e9", to: "#6366f1" },
  { name: "ساعة ذكية Series 7", price: "5,900", tag: "جديد", from: "#a855f7", to: "#ec4899" },
  { name: "باور بانك 20,000", price: "890", tag: "عرض", from: "#f59e0b", to: "#ef4444" },
  { name: "كيبورد ميكانيكي", price: "1,750", tag: "", from: "#10b981", to: "#06b6d4" },
  { name: "شاشة 27\" 165Hz", price: "9,300", tag: "احترافي", from: "#6366f1", to: "#22d3ee" },
  { name: "ماوس جيمنج خفيف", price: "640", tag: "", from: "#ef4444", to: "#f59e0b" },
];

export default function Home() {
  return (
    <main className="min-h-screen bg-grid">
      <div className="glow">
        <div className="mx-auto max-w-6xl px-5">
          <div className="flex items-center justify-between border-b border-white/10 py-4 text-[13px]">
            <div className="flex items-center gap-2 text-amber-300/90">
              <span className="inline-block h-2 w-2 animate-pulse rounded-full bg-amber-400" />
              بيئة تدريب معملية — الموقع ده بيوضّح كل حاجة بيجمعها عنك
            </div>
            <div className="flex gap-4 text-slate-400">
              <Link href="/lab" className="hover:text-white">إيه ده؟</Link>
              <Link href="/dashboard" className="hover:text-white">الداشبورد</Link>
              <Link href="/runbook" className="hover:text-white">دليل العرض</Link>
            </div>
          </div>

          <header className="flex items-center justify-between py-6">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-cyan-400 to-indigo-500 text-lg font-black text-slate-950">
                ن
              </div>
              <div>
                <div className="text-lg font-bold">متجر النيل</div>
                <div className="text-xs text-slate-400">إلكترونيات · أسيوط</div>
              </div>
            </div>
            <nav className="hidden gap-6 text-sm text-slate-300 md:flex">
              <span>الرئيسية</span>
              <span>المنتجات</span>
              <span>العروض</span>
              <span>تواصل معنا</span>
            </nav>
            <div className="rounded-full border border-white/15 px-4 py-2 text-xs text-slate-300">
              🛒 السلة (0)
            </div>
          </header>

          <section className="grid items-center gap-8 py-10 md:grid-cols-2">
            <div className="rise">
              <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-cyan-400/30 bg-cyan-400/10 px-3 py-1 text-xs text-cyan-200">
                خصم 25% على السماعات
              </div>
              <h1 className="text-4xl font-black leading-tight md:text-5xl">
                كل اللي محتاجه
                <br />
                <span className="bg-gradient-to-l from-cyan-300 to-indigo-400 bg-clip-text text-transparent">
                  في مكان واحد
                </span>
              </h1>
              <p className="mt-4 max-w-md leading-relaxed text-slate-400">
                إلكترونيات أصلية بضمان محلي، توصيل لكل محافظات مصر، ودفع عند الاستلام.
                صفحة عادية — بس النهارده هتوريك بالظبط إيه اللي بتعرفه عنك.
              </p>
              <div className="mt-7 flex flex-wrap gap-3">
                <button className="rounded-xl bg-gradient-to-l from-cyan-400 to-indigo-500 px-6 py-3 text-sm font-bold text-slate-950">
                  تسوّق دلوقتي
                </button>
                <Link
                  href="/lab"
                  className="rounded-xl border border-white/15 px-6 py-3 text-sm text-slate-200 hover:bg-white/5"
                >
                  إيه اللي الموقع شايفه؟
                </Link>
              </div>
              <div className="mt-8 flex gap-6 text-xs text-slate-500">
                <span>✓ ضمان سنة</span>
                <span>✓ استرجاع 14 يوم</span>
                <span>✓ دفع عند الاستلام</span>
              </div>
            </div>

            <div className="card relative overflow-hidden p-6">
              <div className="absolute -left-16 -top-16 h-48 w-48 rounded-full bg-cyan-500/20 blur-3xl" />
              <div className="relative">
                <div className="mb-4 text-xs text-slate-400">عرض الأسبوع</div>
                <div className="h-44 rounded-xl bg-gradient-to-br from-cyan-400/80 via-indigo-500/70 to-fuchsia-500/70" />
                <div className="mt-4 flex items-end justify-between">
                  <div>
                    <div className="font-bold">سماعات لاسلكية Pro</div>
                    <div className="text-xs text-slate-400">عزل ضوضاء · 40 ساعة</div>
                  </div>
                  <div className="text-left">
                    <div className="text-xs text-slate-500 line-through">3,200</div>
                    <div className="text-lg font-bold text-cyan-300">2,450 ج.م</div>
                  </div>
                </div>
              </div>
            </div>
          </section>

          <section className="py-8">
            <div className="mb-5 flex items-end justify-between">
              <h2 className="text-xl font-bold">المنتجات</h2>
              <span className="text-xs text-slate-500">6 منتجات</span>
            </div>
            <div className="grid grid-cols-2 gap-4 md:grid-cols-3">
              {products.map((p) => (
                <div key={p.name} className="card overflow-hidden p-3">
                  <div
                    className="mb-3 h-28 rounded-lg"
                    style={{ background: `linear-gradient(135deg, ${p.from}, ${p.to})` }}
                  />
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="text-sm font-semibold">{p.name}</div>
                      <div className="mt-1 text-xs text-slate-400">{p.price} ج.م</div>
                    </div>
                    {p.tag && (
                      <span className="rounded-full bg-white/10 px-2 py-0.5 text-[10px] text-slate-300">
                        {p.tag}
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </section>

          <footer className="mt-10 border-t border-white/10 py-8 text-xs text-slate-500">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <span>© 2026 متجر النيل — صفحة تجريبية لمشروع جامعي.</span>
              <span>مفيش منتجات حقيقية، ومفيش بيانات بتتبعت لأي طرف تالت.</span>
            </div>
          </footer>
        </div>
      </div>

      <SiteClient />
    </main>
  );
}
