"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { collectFingerprint, type Dict } from "@/lib/fingerprint";
import DeviceProfile from "@/components/DeviceProfile";

export default function DevicePage() {
  const [fp, setFp] = useState<Dict | null>(null);

  useEffect(() => {
    collectFingerprint().then(setFp).catch(() => setFp({}));
  }, []);

  return (
    <main className="min-h-screen bg-grid">
      <div className="glow min-h-screen">
        <div className="mx-auto max-w-4xl px-5 py-8">
          <div className="mb-6 flex items-center justify-between">
            <Link href="/" className="text-xs text-slate-400 hover:text-white">← الموقع</Link>
            <Link href="/dashboard" className="rounded-full border border-white/15 px-3 py-1.5 text-[11px] text-slate-300">
              الداشبورد
            </Link>
          </div>

          <h1 className="text-2xl font-black">بروفايل الجهاز الكامل</h1>
          <p className="mt-2 text-[12.5px] leading-relaxed text-slate-400">
            كل حاجة المتصفح بيسمح بقراءتها من غير أي صلاحية — مقسّمة على تبويبات. مفيش أي مسح
            للشبكة، ومفيش أي طلب لعنوان خارجي، ومفيش محاولة تتبّع بعد مسح الكوكيز.
          </p>

          <div className="mt-6 card p-4">
            {fp ? <DeviceProfile fp={fp} /> : <div className="py-10 text-center text-xs text-slate-500">بيجمع البيانات…</div>}
          </div>

          <p className="mt-4 text-[10.5px] text-slate-600">
            نفس البيانات بتتخزن في الداتابيز وبتظهر في الداشبورد تحت «بروفايل الجهاز الكامل».
          </p>
        </div>
      </div>
    </main>
  );
}
