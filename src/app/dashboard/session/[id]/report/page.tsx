import Link from "next/link";
import LoginForm from "@/components/LoginForm";
import PrintButton from "@/components/PrintButton";
import { isAuthed } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { STAGES, STATE_LABEL, type StageState } from "@/lib/stages";

export const dynamic = "force-dynamic";

function when(d: Date) {
  return new Date(d).toLocaleString("ar-EG", { hour12: false });
}

export default async function ReportPage({ params }: { params: Promise<{ id: string }> }) {
  if (!(await isAuthed())) return <LoginForm />;
  const { id } = await params;

  const session = await prisma.session.findUnique({
    where: { id },
    include: {
      stages: { orderBy: { index: "asc" } },
      events: { orderBy: { ts: "asc" } },
      fingerprints: { orderBy: { createdAt: "desc" }, take: 1 },
    },
  });
  if (!session) {
    return (
      <main className="min-h-screen bg-grid">
        <div className="mx-auto max-w-3xl px-5 py-16 text-center text-sm text-slate-400">
          الجلسة مش موجودة.
          <div className="mt-4"><Link href="/dashboard" className="text-cyan-300 text-xs">← الداشبورد</Link></div>
        </div>
      </main>
    );
  }

  const fp: any = session.fingerprints[0]?.data ?? null;
  const attacks = session.events.filter((e) => e.source === "attack");
  const snapshots = session.events.filter((e) => e.source === "snapshot");
  const perms = session.events.filter((e) => e.source === "permission").map((e) => ({ at: e.ts, data: e.data as any }));
  const downloads = session.events.filter((e) => e.source === "download").map((e) => ({ at: e.ts, data: e.data as any }));
  const network = session.events.filter((e) => e.source === "network").slice(-1)[0];
  const stages = new Map(session.stages.map((s) => [s.index, s]));

  const box = "card p-4 print:break-inside-avoid";
  const h = "mb-2 text-[13px] font-bold text-slate-200";

  return (
    <main className="min-h-screen bg-grid">
      <div className="glow min-h-screen">
        <div className="mx-auto max-w-4xl px-5 py-6 print:max-w-none print:px-0">
          <header className="mb-5 flex flex-wrap items-center justify-between gap-3 print:hidden">
            <Link href={`/dashboard?s=${session.id}`} className="text-[11px] text-slate-400 hover:text-white">← الداشبورد</Link>
            <div className="flex gap-2">
              <a href={`/api/session/${session.id}/export.csv`} className="rounded-full border border-white/15 px-3 py-1.5 text-[11px] text-slate-300 hover:bg-white/5">
                تصدير CSV
              </a>
              <PrintButton />
            </div>
          </header>

          <div className="mb-5">
            <h1 className="text-2xl font-black">تقرير الجلسة</h1>
            <p className="mono mt-1 text-[11px] text-slate-500">{session.id}</p>
            <p className="mt-1 text-[11px] text-slate-500">
              {when(session.createdAt)} · {session.label ?? "جهاز غير معروف"} · IP {session.ip ?? "—"} · بصمة{" "}
              <span className="mono">{session.deviceHash ?? "—"}</span>
            </p>
          </div>

          <section className={box}>
            <h2 className={h}>١. ملخص الجهاز</h2>
            <div className="grid gap-1 text-[11px] sm:grid-cols-2">
              {[
                ["User-Agent", session.userAgent ?? "—"],
                ["الموديل", fp?.uaData?.highEntropy?.model ?? "—"],
                ["إصدار النظام", fp?.uaData?.highEntropy?.platformVersion ?? fp?.core?.uaPlatform ?? "—"],
                ["المعمارية", fp?.uaData?.highEntropy?.architecture ? `${fp.uaData.highEntropy.architecture}/${fp.uaData.highEntropy.bitness}` : "—"],
                ["الشاشة", fp ? `${fp.screen.width}×${fp.screen.height} @${fp.screen.dpr}x` : "—"],
                ["كارت الرسوميات", fp?.webgl?.unmaskedRenderer ?? fp?.webgl?.renderer ?? "—"],
                ["Canvas", fp?.canvas?.hash ?? "—"],
                ["Audio", fp?.audio?.hash ?? "—"],
                ["الخطوط", fp?.fonts?.count ?? "—"],
                ["المنطقة الزمنية", fp?.core?.timezone ?? "—"],
              ].map(([k, v]) => (
                <div key={String(k)} className="flex justify-between gap-2 border-b border-white/5 py-1">
                  <span className="text-slate-500">{k}</span>
                  <span className="mono max-w-[60%] break-words text-left text-slate-300">{String(v)}</span>
                </div>
              ))}
            </div>
          </section>

          <section className={`${box} mt-3`}>
            <h2 className={h}>٢. سلسلة المراحل</h2>
            <div className="space-y-1.5">
              {STAGES.map((def) => {
                const st = stages.get(def.index);
                const state = (st?.state ?? "locked") as StageState;
                return (
                  <div key={def.index} className="rounded-lg border border-white/5 p-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11.5px] text-slate-200">{def.index}. {def.title}</span>
                      <span className={`text-[10px] ${state === "passed" ? "text-emerald-300" : state === "blocked" ? "text-rose-300" : "text-slate-500"}`}>
                        {STATE_LABEL[state]}
                      </span>
                    </div>
                    {st && (st.evidence as string[])?.length ? (
                      <ul className="mt-1 space-y-0.5">
                        {(st.evidence as string[]).map((e, i) => (
                          <li key={i} className="mono text-[9.5px] text-slate-500">› {e}</li>
                        ))}
                      </ul>
                    ) : null}
                  </div>
                );
              })}
            </div>
          </section>

          <section className={`${box} mt-3`}>
            <h2 className={h}>٣. سجل الصلاحيات ({perms.length})</h2>
            {perms.length === 0 ? (
              <p className="text-[11px] text-slate-500">مفيش طلبات صلاحية في الجلسة دي.</p>
            ) : (
              <div className="space-y-1">
                {perms.map((p, i) => (
                  <div key={i} className="rounded-lg border border-white/5 p-2 text-[10.5px]">
                    <div className="flex justify-between">
                      <span className="text-slate-200">{p.data?.name}</span>
                      <span className={p.data?.state === "granted" ? "text-emerald-300" : "text-rose-300"}>{p.data?.state}</span>
                    </div>
                    <div className="text-slate-500">{p.data?.result}</div>
                    <div className="text-slate-600">
                      قرار المستخدم: {p.data?.decision} · {when(p.at)}
                      {typeof p.data?.durationSec === "number" ? ` · المدة: ${p.data.durationSec} ثانية` : ""}
                      {" · محتوى متخزن: "}
                      {p.data?.stored === true ? "نعم" : "لا"}
                      {p.data?.error ? ` · ${p.data.error}` : ""}
                    </div>
                    {p.data?.protection && <div className="text-slate-600">الحماية: {p.data.protection}</div>}
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className={`${box} mt-3`}>
            <h2 className={h}>٣ب. صور التقطها المستخدم ({snapshots.length})</h2>
            {snapshots.length === 0 ? (
              <p className="text-[11px] text-slate-500">
                مفيش صور. الالتقاط يدوي بس: المستخدم بيضغط «التقاط صورة» ويشوفها قبل ما تتحفظ.
              </p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {snapshots.map((sn) => {
                  const d = sn.data as any;
                  return (
                    <div key={sn.id} className="rounded-lg border border-white/10 bg-white/[0.02] p-2">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={d?.image} alt="صورة المستخدم" className="max-h-52 rounded-md" />
                      <div className="mt-1 text-[10px] text-slate-500">
                        {when(sn.ts)} · التقاط يدوي بضغطة المستخدم · مش تلقائي
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          <section className={`${box} mt-3`}>
            <h2 className={h}>٤. اختبار التنزيل</h2>
            {downloads.length === 0 ? (
              <p className="text-[11px] text-slate-500">مفيش اختبار تنزيل.</p>
            ) : (
              downloads.map((d, i) => (
                <div key={i} className="mb-1 rounded-lg border border-white/5 p-2 text-[10.5px]">
                  <div className="flex justify-between"><span className="text-slate-500">بدأ</span><span className="text-slate-200">{d.data?.started ? "أيوه" : "لأ"}</span></div>
                  <div className="flex justify-between"><span className="text-slate-500">الملف</span><span className="mono text-slate-200">{d.data?.filename} · {d.data?.bytes} بايت</span></div>
                  <div className="flex justify-between"><span className="text-slate-500">MIME</span><span className="mono text-slate-300">{d.data?.mime}</span></div>
                  <div className="flex justify-between"><span className="text-slate-500">المصدر</span><span className="mono text-slate-400">{d.data?.source}</span></div>
                  <div className="flex justify-between"><span className="text-slate-500">الوقت</span><span className="text-slate-400">{when(d.at)}</span></div>
                  <div className="flex justify-between"><span className="text-slate-500">اتحفظ</span><span className="text-slate-300">{d.data?.saved}</span></div>
                  <div className="flex justify-between"><span className="text-slate-500">فتحه المستخدم</span><span className="text-slate-300">{d.data?.opened}</span></div>
                </div>
              ))
            )}
          </section>

          <section className={`${box} mt-3`}>
            <h2 className={h}>٥. وحدة الشبكة</h2>
            {!network ? (
              <p className="text-[11px] text-slate-500">مفيش اختبار شبكة في الجلسة دي.</p>
            ) : (
              <div className="grid gap-1 text-[10.5px]">
                {(() => {
                  const n = network.data as any;
                  return (
                    <>
                      <div className="flex justify-between"><span className="text-slate-500">Public IP</span><span className="mono text-slate-200">{n?.publicIp ?? "—"} ({n?.ipClass})</span></div>
                      <div className="flex justify-between"><span className="text-slate-500">المنطقة الزمنية</span><span className="text-slate-300">{n?.timezone}</span></div>
                      <div className="flex justify-between"><span className="text-slate-500">WebRTC</span><span className="text-slate-300">{n?.webrtc?.candidates} مرشح · {n?.webrtc?.mdns} mDNS · {n?.webrtc?.ips} IP مكشوف</span></div>
                      <div className="flex justify-between"><span className="text-slate-500">PNA</span><span className="text-slate-300">{(n?.pna ?? []).filter((p: any) => p.blocked).length} محاولة مرفوضة</span></div>
                      <div className="text-slate-500">{n?.vpnHint}</div>
                    </>
                  );
                })()}
              </div>
            )}
          </section>

          <section className={`${box} mt-3`}>
            <h2 className={h}>٦. سجل الأحداث ({session.events.length})</h2>
            <div className="space-y-1">
              {session.events.map((e) => (
                <div key={e.id} className="flex justify-between gap-2 border-b border-white/5 py-1 text-[10px]">
                  <span className="text-slate-500">{when(e.ts)} · {e.source}</span>
                  <span className="max-w-[60%] text-left text-slate-300">{e.title}</span>
                </div>
              ))}
            </div>
          </section>

          <section className={`${box} mt-3`}>
            <h2 className={h}>٧. محاولات الهجوم (ديموهات المختبر)</h2>
            {attacks.length === 0 ? (
              <p className="text-[11px] text-slate-500">
                مفيش محاولات مسجلة في الجلسة دي. تقدر تسجلها من صفحة الديموهات.
              </p>
            ) : (
              <div className="space-y-1.5">
                {attacks.map((a) => (
                  <div key={a.id} className="rounded-lg border border-white/10 bg-white/[0.02] px-2.5 py-1.5">
                    <div className="flex justify-between gap-2 text-[10px] text-slate-500">
                      <span>{when(a.ts)}</span>
                      <span className="font-mono">{String((a.data as any)?.demo ?? "")}</span>
                    </div>
                    <div className="text-[11.5px] text-slate-200">{a.title}</div>
                    {a.detail && <div className="text-[10.5px] text-slate-400">{a.detail}</div>}
                  </div>
                ))}
              </div>
            )}
            <p className="mt-2 text-[10px] text-slate-500">
              الديموهات على أهداف المختبر المحلية فقط: Clickjacking · UI Redressing · CSRF · XSS.
            </p>
          </section>

          <section className={`${box} mt-3`}>
            <h2 className={h}>٨. مرجع التقنيات</h2>
            <p className="text-[11px] leading-relaxed text-slate-400">
              الجلسة دي بتوثّق الطبقة الأولى (المتصفح) والثانية (التنزيل) بقياس فعلي. الـ20 تقنية اللي بيغطيها التقرير
              — تعريف وطريقة عمل وشروط استغلال ونموذج تهديد ومرجع CVE/CWE وطرق كشف ومنع — موجودة في صفحة
              <a href="/dashboard/techniques" className="mx-1 text-cyan-300 hover:underline">مرجع التقنيات</a>
              وفي <span className="font-mono text-slate-300">docs/TECHNIQUES.md</span>.
            </p>
            <div className="mt-2 grid gap-1.5 sm:grid-cols-4">
              {[
                ["1. Browser Security", "صندوق الرمل · Same-Origin · الصلاحيات"],
                ["2. Browser Download", "التنزيل · النوع · المصدر"],
                ["3. OS Security", "العزل · الصلاحيات · التوقيع"],
                ["4. Network Security", "العزل · البروكسي · الموارد المحلية"],
              ].map(([n, d]) => (
                <div key={n} className="rounded-lg border border-white/10 bg-white/[0.02] p-2">
                  <div className="text-[10px] font-bold text-slate-200">{n}</div>
                  <div className="mt-0.5 text-[9.5px] text-slate-500">{d}</div>
                </div>
              ))}
            </div>
          </section>

          <p className="mt-4 text-center text-[9.5px] text-slate-600">
            تقرير من Web-to-Device Security Lab · كل القيم متجمعة من المتصفح بموافقة المستخدم · مفيش تنفيذ أو استغلال.
          </p>
        </div>
      </div>
    </main>
  );
}
