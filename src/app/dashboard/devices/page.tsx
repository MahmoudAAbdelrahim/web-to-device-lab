import Link from "next/link";
import LoginForm from "@/components/LoginForm";
import { isAuthed } from "@/lib/auth";
import { listDevices } from "@/lib/devices";

export const dynamic = "force-dynamic";

function when(iso: string) {
  try {
    return new Date(iso).toLocaleString("ar-EG", {
      day: "2-digit",
      month: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    });
  } catch {
    return iso;
  }
}

export default async function DevicesPage() {
  if (!(await isAuthed())) return <LoginForm />;
  const { devices, totalVisits } = await listDevices();

  return (
    <main className="min-h-screen bg-grid">
      <div className="glow min-h-screen">
        <div className="mx-auto max-w-6xl px-5 py-6">
          <header className="mb-6 flex flex-wrap items-center justify-between gap-3">
            <div>
              <Link href="/dashboard" className="text-[11px] text-slate-400 hover:text-white">← الداشبورد</Link>
              <h1 className="mt-1 text-xl font-black">الأجهزة اللي دخلت الموقع</h1>
              <p className="text-[11px] text-slate-500">
                كل صف = جهاز واحد. المطابقة تقريبية: نفس الـIP + نفس النظام + نفس الشاشة + تشابه بصمة ≥ 80% = نفس الجهاز،
                والزيارات بتزيد على صفه. (iOS بيغيّر بصمة Canvas/الصوت أحيانًا.)
              </p>
            </div>
            <div className="flex gap-2">
              <div className="card px-4 py-2 text-center">
                <div className="text-xl font-black text-cyan-300">{devices.length}</div>
                <div className="text-[10px] text-slate-500">جهاز مختلف</div>
              </div>
              <div className="card px-4 py-2 text-center">
                <div className="text-xl font-black text-emerald-300">{totalVisits}</div>
                <div className="text-[10px] text-slate-500">إجمالي الزيارات</div>
              </div>
            </div>
          </header>

          {devices.length === 0 ? (
            <div className="card p-10 text-center text-sm text-slate-500">
              مفيش أجهزة لسه. افتح الموقع من أي جهاز وهتلاقيه هنا.
            </div>
          ) : (
            <div className="card overflow-x-auto">
              <table className="w-full min-w-[900px] text-right text-[11.5px]">
                <thead className="border-b border-white/10 text-[10.5px] text-slate-500">
                  <tr>
                    <th className="p-3 font-normal">الجهاز</th>
                    <th className="p-3 font-normal">النظام</th>
                    <th className="p-3 font-normal">المعمارية</th>
                    <th className="p-3 font-normal">كارت الرسوميات</th>
                    <th className="p-3 font-normal">الشاشة</th>
                    <th className="p-3 font-normal">التعرّف</th>
                    <th className="p-3 font-normal">الزيارات</th>
                    <th className="p-3 font-normal">أول ظهور</th>
                    <th className="p-3 font-normal">آخر ظهور</th>
                    <th className="p-3 font-normal">البصمة</th>
                  </tr>
                </thead>
                <tbody>
                  {devices.map((d) => (
                    <tr key={d.hash} className="border-b border-white/5 last:border-0 hover:bg-white/[0.03]">
                      <td className="p-3">
                        <Link href={`/dashboard/devices/${d.hash}`} className="font-bold text-cyan-300 hover:underline">
                          {d.model || d.label || "جهاز غير معروف"}
                        </Link>
                        <div className="text-[10px] text-slate-500">{d.formFactor ?? ""} {d.lastIp ? `· ${d.lastIp}` : ""}</div>
                      </td>
                      <td className="p-3 text-slate-300">{d.osVersion ?? "—"}</td>
                      <td className="p-3 text-slate-300">{d.architecture ?? "—"}</td>
                      <td className="mono max-w-[220px] truncate p-3 text-[10px] text-slate-400" title={d.gpu ?? ""}>
                        {d.gpu ?? "—"}
                      </td>
                      <td className="p-3 text-slate-300">{d.screen ?? "—"}</td>
                      <td className="p-3">
                        <div className="flex items-center gap-2">
                          <div className="h-1.5 w-16 overflow-hidden rounded-full bg-white/10">
                            <div
                              className={`h-full rounded-full ${d.score >= 70 ? "bg-rose-400" : d.score >= 45 ? "bg-amber-400" : "bg-emerald-400"}`}
                              style={{ width: `${d.score}%` }}
                            />
                          </div>
                          <span className="text-[10.5px] text-slate-300">{d.score}</span>
                        </div>
                        <div className="text-[9.5px] text-slate-600">من بين {d.oneIn.toLocaleString("en-US")}</div>
                      </td>
                      <td className="p-3">
                        <span className={`rounded-full px-2 py-0.5 text-[10px] ${d.visits > 1 ? "bg-amber-400/15 text-amber-300" : "bg-white/5 text-slate-400"}`}>
                          {d.visits}
                        </span>
                      </td>
                      <td className="p-3 text-[10.5px] text-slate-400">{when(d.firstSeen)}</td>
                      <td className="p-3 text-[10.5px] text-slate-400">{when(d.lastSeen)}</td>
                      <td className="mono p-3 text-[10px] text-slate-500">{d.hash.slice(0, 10)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <p className="mt-4 text-[10px] text-slate-600">
            الجهاز بيتعرّف عليه من بصمة المتصفح (Canvas + WebGL + Audio + الشاشة + الخطوط + المعمارية)، من غير كوكيز ومن غير تسجيل دخول.
          </p>
        </div>
      </div>
    </main>
  );
}
