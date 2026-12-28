import Link from "next/link";

export const metadata = { title: "دليل العرض — Web-to-Device Lab" };

const prep = [
  "افتح الداشبورد على اللابتوب: /dashboard — وسيبها مفتوحة.",
  "على الموبايل: افتح رابط الموقع في Chrome (مش متصفح جوه تطبيق).",
  "اتأكد إن الداشبورد مكتوب عليها «بث مباشر (SSE)» بالأخضر.",
  "اضغط «إعادة تشغيل» في الداشبورد عشان تبدأ من صفر قدام اللجنة.",
];

const steps: { t: string; say: string; do: string }[] = [
  {
    t: "1. الموقع على الموبايل",
    do: "افتح الرابط وسيب الصفحة الرئيسية ظاهرة.",
    say: "«ده متجر عادي. مش هدوس على أي حاجة ومش هدّي أي صلاحية. خلينا نشوف هو عارف عني إيه.»",
  },
  {
    t: "2. لوحة «الموقع شايف عنك إيه؟»",
    do: "اضغط الزر اللي تحت الشمال، واقرأ بصوت عالي: الموديل، إصدار أندرويد، الشاشة، اللغة، المنطقة الزمنية.",
    say: "«كل ده من غير أي إذن. المتصفح نفسه بيقول ده للسيرفر.»",
  },
  {
    t: "3. الداشبورد — المراحل 1 و2",
    do: "لف على اللابتوب. المرحلتين اتحولوا لـ«اتخطت» بلون أخضر، وتحتهم الأدلة اللي وصلت.",
    say: "«دي المعلومات اللي اتجمعت فعلاً — مش مكتوبة، جاية من الجهاز ده.»",
  },
  {
    t: "4. المراحل 3 و4 و5",
    do: "المراحل دي حمراء «اتمنعت». افتح «إيه اللي كان هيتغير لو الصلاحيات كانت مسموحة؟»",
    say: "«هنا وقفت. المتصفح بيمنع تنفيذ كود أصلي، وأندرويد بيمنع الوصول لأي حاجة حساسة من غير موافقة صريحة.»",
  },
  {
    t: "5. المرحلة 6 — الاتصال بالخادم",
    do: "اقرأ سطر «القناة الوحيدة: نفس الموقع».",
    say: "«مفيش سيرفر تحكم. كل طلب ظاهر في Network tab. مفيش قناة خفية.»",
  },
  {
    t: "6. المرحلة 7 — الشبكة المحلية",
    do: "اقرأ سطر WebRTC: عدد أسماء mDNS مقابل المرشحات.",
    say: "«المتصفح الحديث بيخفي الـIP المحلي باسم عشوائي. وكمان الجهاز مش على نفس شبكة السيرفر، فمفيش اعتراض ترافيك.»",
  },
  {
    t: "7. المرحلة 8 — الانتشار",
    do: "اقرأ سطر «مفيش استمرارية».",
    say: "«مفيش تطبيق شغال ومفيش خدمة، فمفيش انتقال لجهاز تاني.»",
  },
  {
    t: "8. المراحل 9 و10 — الخلاصة",
    do: "اقرأ خلاصة السلسلة وبصمة الجهاز.",
    say: "«السلسلة بتتقفل عند أول حد مش مسموح بيه. واللي فضل معانا: بصمة تعرّف الجهاز.»",
  },
  {
    t: "9. لحظة الإقناع",
    do: "اعمل refresh للموقع من الموبايل، أو اقفل التاب وافتحه تاني، وبعدين بص على الداشبورد.",
    say: "«شوفوا: مكتوب جهاز معروف — زيارة 2. عرفني تاني من غير كوكيز ومن غير تسجيل دخول.»",
  },
];

const faq: { q: string; a: string }[] = [
  {
    q: "ليه مش هجمت؟",
    a: "الهجوم الحقيقي محتاج حاجة من اتنين: ثغرة يوم-صفر في المتصفح، أو تنفيذ كود على الجهاز. الاتنين مش متاحين من صفحة ويب من غير صلاحيات. اللي عملته إني وصلت لآخر حد ممكن، ووثّقت الحد نفسه بالأدلة — وده اللي بيثبت إنك فاهم، مش حافظ.",
  },
  {
    q: "هل ده اختراق؟",
    a: "لأ. الاختراق = وصول غير مصرح به. هنا مفيش وصول لأي حاجة حساسة: مفيش ملفات، مفيش كاميرا، مفيش رسائل. اللي حصل هو جمع معلومات عامة المتصفح بيسمح بها لأي موقع.",
  },
  {
    q: "إيه الفرق بين البصمة والاختراق؟",
    a: "البصمة تعريف بدون إذن — بتبني ملف عن الجهاز. الاختراق تنفيذ أو وصول — بيدخل جوه الجهاز. الأول قانوني وشائع في كل مواقع التتبع، والتاني جريمة.",
  },
  {
    q: "إيه اللي بيحمي المستخدم؟",
    a: "أربع طبقات: صندوق رمل المتصفح (Sandbox)، سياسة نفس الأصل (Same-Origin)، نموذج صلاحيات أندرويد، وإخفاء الـIP المحلي بـ mDNS. كل طبقة لوحدها كفاية توقف مرحلة.",
  },
  {
    q: "إيه أخطر حاجة في المشروع؟",
    a: "البصمة نفسها. مفيش فيها اختراق، لكنها بتعرّف الجهاز تاني بدقة حتى بعد مسح الكوكيز. ده اللي بيخلي التتبع ممكن من غير تسجيل دخول.",
  },
  {
    q: "إزاي نمنع البصمة؟",
    a: "متصفح مقاوم للبصمة (Tor Browser أو Firefox مع resistFingerprinting)، تقليل الإضافات والخطوط، ورفض الصلاحيات غير اللازمة. مفيش منع كامل، لكن بيقلل التفرّد.",
  },
  {
    q: "لو الصلاحيات كانت مسموحة، كان إيه اللي هيتغير؟",
    a: "كان هيبقى فيه وصول للكاميرا والميكروفون والموقع الدقيق، وقراءة الملفات اللي انت تختارها، وإشعارات push. وكل ده كان هيفضل محتاج ضغطة منك — يعني موافقة، مش اختراق.",
  },
  {
    q: "ليه مفيش تطبيق أندرويد في المشروع؟",
    a: "لأن اللجنة مش بتسمح بالتثبيت ولا بالصلاحيات. وده بالظبط اللي بيمنع الجزء الأخير من السلسلة: التنفيذ والاستمرارية. غياب التطبيق جزء من الدرس، مش نقص.",
  },
];

const failures: { when: string; say: string }[] = [
  {
    when: "المرحلة 2 لسه «جارية»",
    say: "«البصمة لسه بتتجمع — ثانيتين.» أو اضغط «تحديث» في اللوحة على الموبايل.",
  },
  {
    when: "موديل الجهاز «غير متاح»",
    say: "«المتصفح ده مش Chromium أو الـClient Hints مقفولة — وده حد إضافي لصالح المستخدم.»",
  },
  {
    when: "WebRTC مش مدعوم",
    say: "«المتصفح بيمنع WebRTC — طبقة حماية إضافية.»",
  },
  {
    when: "الداشبورد مش بتتحدّث",
    say: "«الجلسة محفوظة في الداتابيز — دي آخر حالة مسجلة.» واعمل refresh للصفحة.",
  },
  {
    when: "الصفحة مش بتفتح على الموبايل",
    say: "اتأكد إنها HTTPS وإنها مفتوحة في Chrome مش متصفح جوه تطبيق (in-app).",
  },
];

export default function RunbookPage() {
  return (
    <main className="min-h-screen bg-grid">
      <div className="glow min-h-screen">
        <div className="mx-auto max-w-3xl px-5 py-10">
          <Link href="/dashboard" className="text-xs text-slate-400 hover:text-white">← الداشبورد</Link>

          <h1 className="mt-6 text-3xl font-black">دليل العرض قدام اللجنة</h1>
          <p className="mt-2 text-sm text-slate-400">
            مشروع Web-to-Device Attack — كل خطوة، والكلام اللي تقوله، وإيه اللي يحصل لو حاجة فشلت.
          </p>

          <section className="mt-8">
            <h2 className="text-lg font-bold text-cyan-300">قبل ما تبدأ (5 دقايق)</h2>
            <ul className="mt-3 space-y-2">
              {prep.map((p) => (
                <li key={p} className="flex gap-2 text-[13px] text-slate-300">
                  <span className="text-cyan-400">•</span> {p}
                </li>
              ))}
            </ul>
          </section>

          <section className="mt-10">
            <h2 className="text-lg font-bold text-cyan-300">خطوات العرض (8 دقايق)</h2>
            <div className="mt-4 space-y-3">
              {steps.map((s) => (
                <div key={s.t} className="card p-4">
                  <div className="text-[13px] font-bold text-slate-100">{s.t}</div>
                  <div className="mt-2 text-[11.5px] text-slate-400">
                    <span className="text-slate-500">اعمل: </span>
                    {s.do}
                  </div>
                  <div className="mt-2 rounded-lg border border-cyan-400/20 bg-cyan-400/[0.06] p-2.5 text-[12px] leading-relaxed text-cyan-100/90">
                    <span className="text-cyan-400/70">تقول: </span>
                    {s.say}
                  </div>
                </div>
              ))}
            </div>
          </section>

          <section className="mt-10">
            <h2 className="text-lg font-bold text-rose-300">لو مرحلة فشلت أو مظهرتش</h2>
            <div className="mt-4 space-y-2">
              {failures.map((f) => (
                <div key={f.when} className="rounded-xl border border-white/8 bg-white/[0.02] p-3">
                  <div className="text-[12px] font-bold text-slate-200">{f.when}</div>
                  <div className="mt-1 text-[11.5px] leading-relaxed text-slate-400">{f.say}</div>
                </div>
              ))}
            </div>
          </section>

          <section className="mt-10">
            <h2 className="text-lg font-bold text-emerald-300">أسئلة متوقعة وإجاباتها</h2>
            <div className="mt-4 space-y-2">
              {faq.map((f) => (
                <details key={f.q} className="rounded-xl border border-white/8 bg-white/[0.02] p-3">
                  <summary className="cursor-pointer text-[13px] font-bold text-slate-100">{f.q}</summary>
                  <p className="mt-2 text-[12px] leading-relaxed text-slate-400">{f.a}</p>
                </details>
              ))}
            </div>
          </section>

          <section className="mt-10 rounded-2xl border border-amber-400/25 bg-amber-400/[0.06] p-4">
            <h2 className="text-sm font-bold text-amber-200">حدود المشروع</h2>
            <p className="mt-2 text-[12px] leading-relaxed text-amber-100/85">
              الجهاز جهازك انت، والصفحة بتعرض كل حاجة بتجمعها. مفيش استغلال ثغرات، مفيش برمجيات
              خبيثة، مفيش سيرفر تحكم، ومفيش بيانات أي شخص تاني.
            </p>
          </section>
        </div>
      </div>
    </main>
  );
}
