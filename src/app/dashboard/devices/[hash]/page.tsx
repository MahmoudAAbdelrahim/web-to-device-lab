import Link from "next/link";
import LoginForm from "@/components/LoginForm";
import DeviceProfile from "@/components/DeviceProfile";
import { isAuthed } from "@/lib/auth";
import { getDevice } from "@/lib/devices";
import { scoreFingerprint } from "@/lib/uniqueness";
import { parseOs } from "@/lib/match";

export const dynamic = "force-dynamic";

export default async function DeviceDetailPage({ params }: { params: Promise<{ hash: string }> }) {
  if (!(await isAuthed())) return <LoginForm />;
  const { hash } = await params;
  const data = await getDevice(hash);

  if (!data) {
    return (
      <main className="min-h-screen bg-grid">
        <div className="mx-auto max-w-3xl px-5 py-16 text-center">
          <p className="text-sm text-slate-400">الجهاز مش موجود.</p>
          <Link href="/dashboard/devices" className="mt-4 inline-block text-xs text-cyan-300">← الأجهزة</Link>
        </div>
      </main>
    );
  }

  const { device, sessions } = data;
  const fingerprint: any = data.fingerprint;
  const he = fingerprint?.uaData?.highEntropy ?? {};
  const uniq = scoreFingerprint(fingerprint);

  return (
    <main className="min-h-screen bg-grid">
      <div className="glow min-h-screen">
        <div className="mx-auto max-w-4xl px-5 py-6">
          <Link href="/dashboard/devices" className="text-[11px] text-slate-400 hover:text-white">← كل الأجهزة</Link>

          <header className="mt-2 mb-5 flex flex-wrap items-end justify-between gap-3">
            <div>
              <h1 className="text-xl font-black">{device.label || he.model || "جهاز"}</h1>
              <p className="mono mt-1 text-[10.5px] text-slate-500">{device.hash}</p>
            </div>
            <div className="flex gap-2">
              <div className="card px-3 py-2 text-center">
                <div className="text-lg font-black text-amber-300">{device.visits}</div>
                <div className="text-[9.5px] text-slate-500">زيارة</div>
              </div>
              <div className="card px-3 py-2 text-center">
                <div className="text-lg font-black text-cyan-300">{sessions.length}</div>
                <div className="text-[9.5px] text-slate-500">جلسة</div>
              </div>
            </div>
          </header>

          <div className="card mb-4 p-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="text-[10px] text-slate-500">درجة التعرّف</div>
                <div className="mt-0.5 flex items-end gap-2">
                  <span className={`text-3xl font-black ${uniq.score >= 70 ? "text-rose-300" : uniq.score >= 45 ? "text-amber-300" : "text-emerald-300"}`}>
                    {uniq.score}
                  </span>
                  <span className="pb-1 text-[10.5px] text-slate-400">/100 · {uniq.verdict} · من بين {uniq.oneIn.toLocaleString("en-US")}</span>
                </div>
              </div>
              <div className="text-left text-[10px] text-slate-500">
                <div>أول ظهور: {new Date(device.firstSeen).toLocaleString("ar-EG", { hour12: false })}</div>
                <div>آخر ظهور: {new Date(device.lastSeen).toLocaleString("ar-EG", { hour12: false })}</div>
                <div>آخر IP: <span className="mono">{device.lastIp ?? "—"}</span></div>
              </div>
            </div>
            <div className="mt-3 grid gap-1 sm:grid-cols-2">
              {uniq.factors.map((f) => (
                <div key={f.label} className="flex items-center gap-2">
                  <span className="w-36 shrink-0 text-[10px] text-slate-500">{f.label}</span>
                  <div className="h-1 flex-1 overflow-hidden rounded-full bg-white/10">
                    <div className="h-full rounded-full bg-cyan-400/70" style={{ width: `${(f.points / f.max) * 100}%` }} />
                  </div>
                  <span className="w-9 text-left text-[9px] text-slate-600">{f.points}</span>
                </div>
              ))}
            </div>
            <p className="mt-2 text-[9.5px] text-slate-600">
              التطابق تقريبي: نفس الجهاز ممكن يتطابق حتى لو بصمة Canvas أو الصوت اتغيرت (شائع في iOS).
            </p>
          </div>

          <div className="mb-4 grid gap-2 text-[11px] sm:grid-cols-3">
            {[
              ["النظام", he.platformVersion ?? parseOs(fingerprint?.core?.userAgent ?? "") ?? "—"],
              ["المعمارية", he.architecture ? `${he.architecture}/${he.bitness ?? "—"}` : "—"],
              ["كارت الرسوميات", fingerprint?.webgl?.unmaskedRenderer ?? fingerprint?.webgl?.renderer ?? "—"],
            ].map(([k, v]) => (
              <div key={String(k)} className="card p-3">
                <div className="text-[10px] text-slate-500">{k}</div>
                <div className="mono mt-1 break-words text-[10.5px] text-slate-200">{String(v)}</div>
              </div>
            ))}
          </div>

          <div className="card p-4">
            {fingerprint ? (
              <DeviceProfile fp={fingerprint} />
            ) : (
              <p className="text-[11px] text-slate-500">مفيش بصمة محفوظة للجهاز ده.</p>
            )}
          </div>

          <div className="card mt-4 p-4">
            <h2 className="mb-2 text-sm font-bold">الجلسات</h2>
            <div className="space-y-1.5">
              {sessions.map((s) => (
                <div key={s.id} className="flex items-center justify-between border-b border-white/5 pb-1.5 text-[11px] last:border-0">
                  <Link href={`/dashboard?s=${s.id}`} className="mono text-cyan-300 hover:underline">
                    {s.id.slice(-8)}
                  </Link>
                  <span className="text-slate-500">{new Date(s.createdAt).toLocaleString("ar-EG", { hour12: false })}</span>
                  <span className="text-slate-400">{s.stage}/10 · {s.events} حدث</span>
                </div>
              ))}
              {!sessions.length && <p className="text-[11px] text-slate-500">مفيش جلسات.</p>}
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
