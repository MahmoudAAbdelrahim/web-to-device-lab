"use client";

export default function PrintButton() {
  return (
    <button
      onClick={() => window.print()}
      className="rounded-full border border-white/15 px-3 py-1.5 text-[11px] text-slate-300 hover:bg-white/5"
    >
      طباعة / حفظ PDF
    </button>
  );
}
