import Link from "next/link";

export const metadata = { title: "سياسة الخصوصية — متجر النيل" };

export default function PrivacyPage() {
  return (
    <main className="min-h-screen bg-grid">
      <div className="glow min-h-screen">
        <div className="mx-auto max-w-3xl px-5 py-10">
          <Link href="/" className="text-[12px] text-slate-400 hover:text-white">← رجوع للمتجر</Link>
          <h1 className="mt-3 text-2xl font-black">سياسة الخصوصية</h1>
          <p className="mt-2 text-[12px] text-slate-500">
            الموقع ده موقع تدريبي لمشروع جامعي. الصفحة دي بتوضّح بالظبط إيه اللي بيتجمع وإيه اللي مش بيتجمع.
          </p>

          <section className="card mt-6 p-4">
            <h2 className="text-[14px] font-bold">البيانات اللي بتتجمع</h2>
            <ul className="mt-2 list-disc space-y-1 pr-5 text-[12px] leading-relaxed text-slate-300">
              <li>خصائص الجهاز والمتصفح: نوع المتصفح، نظام التشغيل، نوع الجهاز، دقة الشاشة، كثافة البكسل.</li>
              <li>خصائص الرسوميات والصوت: كارت الرسوميات، إضافات WebGL، بصمة Canvas، بصمة AudioContext.</li>
              <li>الخطوط المتاحة، إعدادات اللغة والمنطقة الزمنية، عدد أنوية المعالج، الذاكرة التقديرية.</li>
              <li>عنوان IP الظاهر للشبكة (بيوصل للسيرفر مع أي طلب HTTP عادي).</li>
              <li>نتائج طلبات الصلاحيات اللي انت بتوافق عليها بنفسك، مع وقت الطلب والنتيجة.</li>
            </ul>
          </section>

          <section className="card mt-3 p-4">
            <h2 className="text-[14px] font-bold">اللي مش بيتجمع ومش بيتخزن</h2>
            <ul className="mt-2 list-disc space-y-1 pr-5 text-[12px] leading-relaxed text-slate-300">
              <li><b>الكاميرا والميكروفون:</b> الفتح بيبدأ بضغطتك انت، وبيقفل بعد ١٠ ثواني أو بزرار إيقاف. مفيش تسجيل، مفيش تخزين، ومفيش رفع لأي صورة أو صوت.</li>
              <li><b>الصورة:</b> لو انت ضغطت «التقاط صورة» بنفسك، بتتفرج عليها الأول وبعدين تقرر تحفظها في التقرير أو تمسحها.</li>
              <li><b>الموقع:</b> الإحداثيات بتتعرض على الشاشة بعد موافقتك، والخريطة مش بتتحمّل غير لما تضغط انت.</li>
              <li><b>الحافظة (Clipboard):</b> بيتسجل طول النص بس، مش محتواه.</li>
              <li>مفيش كلمات مرور، مفيش بيانات دفع، مفيش محتوى رسايل، ومفيش بيانات بتتبعت لأي طرف تالت لأغراض إعلانية.</li>
            </ul>
          </section>

          <section className="card mt-3 p-4">
            <h2 className="text-[14px] font-bold">مدة الاحتفاظ وحذف البيانات</h2>
            <p className="mt-2 text-[12px] leading-relaxed text-slate-300">
              البيانات بتتحفظ في قاعدة بيانات المشروع للعرض والتحليل بس. لو عايز تحذف بياناتك، ابعت طلب لمالك
              الموقع ويتم مسح كل صفوف جلساتك، ومعاه أي صورة كنت حفظتها بنفسك.
            </p>
          </section>

          <p className="mt-6 text-[11px] text-slate-500">
            لأي سؤال عن البيانات: راسل مالك الموقع. آخر تحديث: 2026.
          </p>
        </div>
      </div>
    </main>
  );
}
