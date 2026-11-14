"use client";
// Owner dashboard for the pilot: usage per student and the latest "report this answer" flags.
// Needs the ADMIN_TOKEN (kept only in this browser tab).
import { useEffect, useState } from "react";

type Row = Record<string, string | number | null>;
interface Summary { today: Row[]; month: Row[]; feedback: Row[] }
interface TeacherRow { id: string; name: string; subjects: string[]; status: string; notes: number }

function Teachers({ token }: { token: string }) {
  const [list, setList] = useState<TeacherRow[]>([]);
  const [name, setName] = useState("");
  const [link, setLink] = useState("");
  const auth = { Authorization: `Bearer ${token}`, "Content-Type": "application/json" };
  const load = async () => {
    const res = await fetch("/api/admin/teachers", { headers: auth }).catch(() => null);
    if (res?.ok) setList(((await res.json()) as { teachers: TeacherRow[] }).teachers);
  };
  useEffect(() => void load(), []); // eslint-disable-line react-hooks/exhaustive-deps
  const create = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/admin/teachers", { method: "POST", headers: auth, body: JSON.stringify({ name }) });
    if (res.ok) (setLink(((await res.json()) as { inviteLink: string }).inviteLink), setName(""), await load());
  };
  const set = async (id: string, status: string) => {
    await fetch("/api/admin/teachers", { method: "PATCH", headers: auth, body: JSON.stringify({ id, status }) });
    await load();
  };
  return (
    <>
      <h2 className="mt-8 text-lg font-bold">Teachers ({list.length})</h2>
      <form onSubmit={create} className="mt-2 flex gap-2">
        <input value={name} onChange={(e) => setName(e.target.value)} placeholder="New teacher's name" className="min-h-11 flex-1 rounded-xl border border-border bg-card px-3" />
        <button className="press min-h-11 rounded-xl bg-accent px-5 font-bold text-on-accent">Create invite</button>
      </form>
      {link && <p className="mt-2 break-all rounded-xl bg-surface-2 p-3 text-sm">Send this link (shown once): <b>{link}</b></p>}
      <ul className="mt-2 divide-y divide-border rounded-2xl border border-border bg-card text-sm">
        {list.map((t) => (
          <li key={t.id} className="flex flex-wrap items-center gap-2 p-3">
            <span className="min-w-0 flex-1"><b>{t.name}</b> <span className="text-muted">{t.subjects.join(", ")} · {t.notes} notes · {t.status}</span></span>
            {t.status !== "live" && <button onClick={() => void set(t.id, "live")} className="press min-h-11 rounded-xl bg-accent px-3 font-bold text-on-accent">Approve</button>}
            {t.status === "live" && <button onClick={() => void set(t.id, "suspended")} className="press min-h-11 rounded-xl px-3 font-semibold text-danger">Pause</button>}
          </li>
        ))}
        {!list.length && <li className="p-3 text-muted">No teachers yet. Vigya is built in.</li>}
      </ul>
    </>
  );
}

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
          <Teachers token={token} />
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
