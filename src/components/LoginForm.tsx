"use client";

import { useState } from "react";

export default function LoginForm() {
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    const res = await fetch("/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password }),
    });
    if (res.ok) {
      window.location.reload();
    } else {
      setError("الباسورد غلط");
      setBusy(false);
    }
  };

  return (
    <main className="min-h-screen bg-grid">
      <div className="glow flex min-h-screen items-center justify-center px-5">
        <form onSubmit={submit} className="card w-full max-w-sm p-6">
          <div className="mb-1 flex items-center gap-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-cyan-400 to-indigo-500 text-sm font-black text-slate-950">
              W
            </div>
            <h1 className="text-base font-black">داشبورد المشروع</h1>
          </div>
          <p className="mb-5 text-[11.5px] text-slate-400">الداشبورد محمي — اكتب الباسورد.</p>

          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="الباسورد"
            autoFocus
            className="w-full rounded-xl border border-white/10 bg-black/30 px-3 py-2.5 text-sm outline-none focus:border-cyan-400/50"
          />
          {error && <p className="mt-2 text-[11px] text-rose-400">{error}</p>}

          <button
            type="submit"
            disabled={busy || !password}
            className="mt-4 w-full rounded-xl bg-gradient-to-l from-cyan-400 to-indigo-500 py-2.5 text-sm font-bold text-slate-950 disabled:opacity-50"
          >
            {busy ? "…" : "دخول"}
          </button>

          <p className="mt-4 text-center text-[10px] text-slate-600">
            الجلسة بتفضل 8 ساعات. الموقع وصفحة العرض مفتوحين من غير باسورد.
          </p>
        </form>
      </div>
    </main>
  );
}
