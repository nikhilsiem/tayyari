"use client";
// Owner dashboard for the pilot: usage per student and the latest "report this answer" flags.
// Needs the ADMIN_TOKEN (kept only in this browser tab).
import { useEffect, useState } from "react";
import TeacherFace from "@/components/TeacherFace";
import { BATCH_PRICES, PLANS, type TeacherPlan } from "@/lib/teachers";
import type { CostRow } from "@/lib/server/cost-meter";

type Row = Record<string, string | number | null>;
interface Summary { today: Row[]; month: Row[]; feedback: Row[]; db?: boolean }
interface AdminTeacher { id: string; name: string; tagline: string; portrait: string; approved: boolean; questions7d: number; notesChars?: number; createdAt?: string; planInfo?: TeacherPlan }

/** Created teachers: approve to show them in the public list (they are always reachable by their own link). */
function TeacherApprovals({ token }: { token: string }) {
  const [list, setList] = useState<AdminTeacher[] | null>(null);
  const load = () =>
    fetch("/api/admin/teachers", { headers: { Authorization: `Bearer ${token}` } })
      .then((r) => (r.ok ? r.json() : { teachers: [] }))
      .then((j: { teachers: AdminTeacher[] }) => setList(j.teachers))
      .catch(() => setList([]));
  useEffect(() => {
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);
  const toggle = async (t: AdminTeacher) => {
    await fetch("/api/admin/teachers", { method: "POST", headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" }, body: JSON.stringify({ id: t.id, listed: !t.approved }) });
    void load();
  };
  if (!list) return <p className="mt-2 text-muted">Loading teachers…</p>;
  if (!list.length) return <p className="mt-2 text-muted">No teachers created yet.</p>;
  return (
    <div className="mt-2 grid grid-cols-[minmax(0,1fr)] gap-2">
      {list.map((t) => (
        <div key={t.id} className="flex flex-wrap items-center gap-3 rounded-2xl border border-border bg-card p-3 text-sm">
          <TeacherFace t={t} alt="" className="h-12 w-12 rounded-xl object-cover object-[50%_28%]" />
          <div className="min-w-0 flex-1 basis-48">
            <a href={`/t/${t.id}`} target="_blank" rel="noreferrer" className="font-bold">{t.name}</a>
            <div className="break-words text-muted">{t.tagline} · {t.questions7d} questions in 7 days · {(t.notesChars ?? 0).toLocaleString()} chars of notes · {String(t.createdAt ?? "").slice(0, 10)}</div>
          </div>
          <PlanEdit t={t} token={token} onSaved={() => void load()} />
          <button type="button" onClick={() => void toggle(t)} className={`min-h-10 rounded-full px-4 font-bold ${t.approved ? "border border-border" : "bg-accent text-on-accent"}`}>
            {t.approved ? "Hide from public list" : "Show in public list"}
          </button>
        </div>
      ))}
    </div>
  );
}

/** Plan, price and dates for one tutor. Payment is taken by UPI by hand; this records it. */
function PlanEdit({ t, token, onSaved }: { t: AdminTeacher; token: string; onSaved: () => void }) {
  const p = t.planInfo ?? { plan: null, trialEndsAt: null, price: null, paidUntil: null };
  const save = async (patch: Partial<TeacherPlan>) => {
    const r = await fetch("/api/admin/teachers", { method: "POST", headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" }, body: JSON.stringify({ id: t.id, ...patch }) });
    if (!r.ok) alert("Could not save the plan.");
    onSaved();
  };
  const day = (iso: string | null) => (iso ? iso.slice(0, 10) : "");
  const late = p.plan === "trial" && p.trialEndsAt && Date.parse(p.trialEndsAt) < Date.now();
  return (
    <div className="flex flex-wrap items-center gap-1 text-xs">
      <select aria-label="Plan" value={p.plan ?? ""} onChange={(e) => void save({ plan: (e.target.value || null) as TeacherPlan["plan"] })} className="min-h-9 rounded-lg border border-border bg-card px-1">
        <option value="">no plan</option>
        {PLANS.map((x) => <option key={x} value={x}>{x}</option>)}
      </select>
      {p.plan === "trial" && (
        <label className={late ? "font-bold text-danger" : "text-muted"}>
          ends <input type="date" value={day(p.trialEndsAt)} onChange={(e) => void save({ trialEndsAt: e.target.value || null })} className="rounded border border-border bg-card" />
        </label>
      )}
      {p.plan === "batch" && (
        <>
          <select aria-label="Price" value={p.price ?? ""} onChange={(e) => void save({ price: e.target.value ? Number(e.target.value) : null })} className="min-h-9 rounded-lg border border-border bg-card px-1">
            <option value="">price</option>
            {BATCH_PRICES.map((x) => <option key={x} value={x}>Rs {x}</option>)}
          </select>
          <label className="text-muted">
            paid until <input type="date" value={day(p.paidUntil)} onChange={(e) => void save({ paidUntil: e.target.value || null })} className="rounded border border-border bg-card" />
          </label>
        </>
      )}
    </div>
  );
}

/** The tutor pilot: what this month cost per active student at paid-vendor rates, and the weekly go/kill sheet. */
function PilotPanel({ token }: { token: string }) {
  const [d, setD] = useState<{ month: { from: string; to: string; cost: CostRow[] }; tutors: { teacher: { id: string; name: string } }[] } | null>(null);
  const [err, setErr] = useState(false);
  useEffect(() => {
    fetch("/api/admin/pilot?weeks=6", { headers: { Authorization: `Bearer ${token}` } })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
      .then(setD)
      .catch(() => setErr(true));
  }, [token]);
  const csv = async () => {
    const r = await fetch("/api/admin/pilot?weeks=6&format=csv", { headers: { Authorization: `Bearer ${token}` } });
    if (!r.ok) return alert("Could not export.");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(await r.blob());
    a.download = `brightor-pilot-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(a.href);
  };
  if (err) return <p className="mt-2 text-muted">The pilot numbers could not load.</p>;
  if (!d) return <p className="mt-2 text-muted">Loading the pilot numbers…</p>;
  const name = (id: string) => (id === "*" ? "All" : (d.tutors.find((x) => x.teacher.id === id)?.teacher.name ?? id));
  const rs = (v: number | null) => (v === null ? "–" : `Rs ${v.toFixed(2)}`);
  return (
    <div className="mt-2 space-y-2">
      <p className="text-sm text-muted">
        {d.month.from} to {d.month.to}. Usage is measured. Prices are the paid vendors&apos; list rates (COST_RATES), not today&apos;s free-tier bill. Target: Rs 20 or less per active student.
      </p>
      <div className="overflow-x-auto rounded-2xl border border-border bg-card">
        <table className="w-full min-w-[560px] text-left text-sm tabular-nums">
          <thead className="bg-surface-2 text-muted"><tr><th className="p-2">Teacher</th><th>Active students</th><th>Answers</th><th>Cost</th><th>Per active student</th><th>Speech from cache</th></tr></thead>
          <tbody>
            {d.month.cost.map((r) => (
              <tr key={r.teacherId} className={`border-t border-border ${r.teacherId === "*" ? "font-bold" : ""}`}>
                <td className="p-2">{name(r.teacherId)}</td><td>{r.activeStudents}</td><td>{r.answers}</td><td>{rs(r.cost)}</td>
                <td className={r.costPerActiveStudent !== null && r.costPerActiveStudent > 20 ? "font-bold text-danger" : ""}>{rs(r.costPerActiveStudent)}</td>
                <td>{r.cacheHitRate === null ? "–" : `${Math.round(r.cacheHitRate * 100)}%`}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <button type="button" onClick={() => void csv()} className="press min-h-10 rounded-full border border-border px-4 text-sm font-bold">
        Download the weekly signals (CSV)
      </button>
    </div>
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
          {data.db === false && <p className="mt-6 rounded-2xl bg-surface-2 p-3 text-sm text-muted">No database is connected, so this page cannot record student usage or reports. Tutors and pilot numbers below come from memory and reset when the server restarts.</p>}
          {data.db !== false && (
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
            </>
          )}
          <h2 className="mt-8 text-lg font-bold">Tutor pilot: cost and signals</h2>
          <PilotPanel token={token} />
          <h2 className="mt-8 text-lg font-bold">AI teachers</h2>
          <TeacherApprovals token={token} />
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
