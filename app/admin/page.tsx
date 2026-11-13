"use client";
// Owner dashboard for the pilot: usage per student and the latest "report this answer" flags.
// Needs the ADMIN_TOKEN (kept only in this browser tab).
import { useEffect, useState } from "react";

type Row = Record<string, string | number | null>;
interface Summary { today: Row[]; month: Row[]; feedback: Row[] }

export default function AdminPage() {
  const [token, setToken] = useState("");
  const [data, setData] = useState<Summary | null>(null);
  const [err, setErr] = useState("");

  const load = async (t = token) => {
    setErr("");
    const res = await fetch("/api/admin/summary", { headers: { Authorization: `Bearer ${t}` } }).catch(() => null);
    if (!res || !res.ok) return setErr(res?.status === 401 ? "Wrong token." : "Could not load (is the database connected?).");
    sessionStorage.setItem("tayyari.admin", t);
    setData((await res.json()) as Summary);
  };

  useEffect(() => {
    const t = sessionStorage.getItem("tayyari.admin");
    if (t) {
      setToken(t);
      void load(t);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const n = (v: unknown) => Math.round(Number(v ?? 0) * 10) / 10;

  return (
    <main className="mx-auto max-w-5xl px-4 py-8">
      <h1 className="text-2xl font-extrabold">Pilot dashboard</h1>
      <form className="mt-4 flex gap-2" onSubmit={(e) => (e.preventDefault(), void load())}>
        <input value={token} onChange={(e) => setToken(e.target.value)} type="password" placeholder="Admin token" className="min-h-11 flex-1 rounded-xl border border-border bg-card px-3" />
        <button className="press min-h-11 rounded-xl bg-accent px-5 font-bold text-on-accent">Load</button>
      </form>
      {err && <p className="mt-3 font-semibold text-danger">{err}</p>}
      {data && (
        <>
          <h2 className="mt-8 text-lg font-bold">This month</h2>
          <div className="mt-2 overflow-x-auto rounded-2xl border border-border bg-card">
            <table className="w-full min-w-[560px] text-left text-sm">
              <thead className="bg-surface-2 text-muted"><tr><th className="p-2">Student</th><th>Answers</th><th>Voice turns</th><th>Voice chars</th><th>Avatar min (cap)</th></tr></thead>
              <tbody>
                {data.month.map((r) => (
                  <tr key={String(r.code)} className="border-t border-border"><td className="p-2 font-semibold">{r.name}</td><td>{r.answers}</td><td>{r.voice_turns}</td><td>{r.voice_chars}</td><td>{n(r.avatar_min)} ({r.avatar_cap})</td></tr>
                ))}
              </tbody>
            </table>
          </div>
          <h2 className="mt-8 text-lg font-bold">Today (answers vs daily limit)</h2>
          <div className="mt-2 flex flex-wrap gap-2">
            {data.today.filter((r) => Number(r.answers) > 0).map((r) => (
              <span key={String(r.code)} className="rounded-full bg-surface-2 px-3 py-1 text-sm font-semibold">{r.name}: {r.answers}/{r.cap}</span>
            ))}
            {!data.today.some((r) => Number(r.answers) > 0) && <span className="text-muted">No answers yet today.</span>}
          </div>
          <h2 className="mt-8 text-lg font-bold">Reported answers ({data.feedback.length})</h2>
          <div className="mt-2 grid gap-3">
            {data.feedback.map((f, i) => (
              <article key={i} className="rounded-2xl border border-border bg-card p-4 text-sm">
                <div className="flex flex-wrap gap-2 font-semibold text-muted">
                  <span>{String(f.created_at ?? "").slice(0, 16).replace("T", " ")}</span><span>{f.name}</span><span>{f.reason}</span><span>{f.language}</span><span>{f.mode}</span>
                </div>
                <p className="mt-2"><b>Question:</b> {f.question}</p>
                <p className="mt-1 whitespace-pre-wrap"><b>Answer:</b> {String(f.answer ?? "").slice(0, 700)}</p>
              </article>
            ))}
            {!data.feedback.length && <p className="text-muted">Nothing reported yet.</p>}
          </div>
        </>
      )}
    </main>
  );
}
