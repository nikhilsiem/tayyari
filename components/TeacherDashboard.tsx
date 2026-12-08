"use client";
// The teacher's view of their AI teacher: students, questions per day, topics, languages, and the questions it could not
// ground in any notes ("add a note for this"). Loaded with the teacher's edit key.
import { useEffect, useState } from "react";
import { LANGUAGES } from "@/lib/types";
import type { StudentRow, TeacherStats } from "@/lib/server/teacher-stats";
import type { TeacherFlag } from "@/lib/server/teacher-flags";
import type { WeekSignals } from "@/lib/server/pilot-signals";

const langName = (code: string) => LANGUAGES.find((l) => l.code === code)?.name ?? code;
const pct = (x: number) => `${Math.round(x * 100)}%`;
const labelOf = (student: string) => student.replace(/[^a-z0-9]/gi, "").slice(0, 4).toUpperCase();
const REASON: Record<string, string> = { wrong: "Wrong answer", language: "Wrong language", unclear: "Unclear", other: "Other" };
/** "Today 7:40 pm", "Yesterday 6:05 pm", "Tue 10 Dec, 8:15 pm" (India time). */
function when(iso: string): string {
  const d = new Date(iso);
  const day = (x: Date) => x.toLocaleDateString("en-IN", { timeZone: "Asia/Kolkata" });
  const time = d.toLocaleTimeString("en-IN", { timeZone: "Asia/Kolkata", hour: "numeric", minute: "2-digit" });
  if (day(d) === day(new Date())) return `Today ${time}`;
  if (day(d) === day(new Date(Date.now() - 86_400_000))) return `Yesterday ${time}`;
  return `${d.toLocaleDateString("en-IN", { timeZone: "Asia/Kolkata", weekday: "short", day: "numeric", month: "short" })}, ${time}`;
}
const H3 = ({ children }: { children: React.ReactNode }) => <h3 className="mb-1 text-xs font-bold uppercase tracking-wider text-muted">{children}</h3>;

export default function TeacherDashboard({ id, editKey, onAddNote }: { id: string; editKey: string; onAddNote?: (q: string) => void }) {
  const [days, setDays] = useState(7);
  const [s, setS] = useState<TeacherStats | null>(null);
  const [err, setErr] = useState(false);
  const [flags, setFlags] = useState<TeacherFlag[]>([]);
  const [weeks, setWeeks] = useState<WeekSignals[] | null>(null);

  useEffect(() => {
    let live = true;
    const load = () =>
      fetch(`/api/teachers/${id}/stats?days=${days}`, { headers: { "x-edit-key": editKey }, cache: "no-store" })
        .then((r) => (r.ok ? (r.json() as Promise<TeacherStats>) : Promise.reject(new Error(String(r.status)))))
        .then((x) => live && (setS(x), setErr(false)))
        .catch(() => live && setErr(true));
    const loadFlags = () =>
      fetch(`/api/teachers/${id}/flags`, { headers: { "x-edit-key": editKey }, cache: "no-store" })
        .then((r) => (r.ok ? (r.json() as Promise<{ flags: TeacherFlag[] }>) : null))
        .then((x) => live && x && setFlags(x.flags))
        .catch(() => {});
    void load();
    void loadFlags();
    fetch(`/api/teachers/${id}/signals?weeks=4`, { headers: { "x-edit-key": editKey }, cache: "no-store" })
      .then((r) => (r.ok ? (r.json() as Promise<{ weeks: WeekSignals[] }>) : null))
      .then((x) => live && x && setWeeks(x.weeks))
      .catch(() => {});
    const t = setInterval(() => (load(), loadFlags()), 20_000); // live during a demo
    return () => {
      live = false;
      clearInterval(t);
    };
  }, [id, editKey, days]);

  if (err && !s) return <p className="card p-4 text-sm text-muted">The dashboard could not load right now.</p>;
  if (!s) return <p className="card p-4 text-sm text-muted">Loading your dashboard…</p>;
  const max = Math.max(1, ...s.perDay.map((d) => d.questions));
  const review = (fid: string) => {
    setFlags((f) => f.map((x) => (x.id === fid ? { ...x, reviewed: true } : x)));
    void fetch(`/api/teachers/${id}/flags`, { method: "POST", headers: { "x-edit-key": editKey, "Content-Type": "application/json" }, body: JSON.stringify({ id: fid }) });
  };
  const open = flags.filter((f) => !f.reviewed);

  return (
    <section className="card space-y-4 p-4">
      <div className="flex items-center gap-2">
        <h2 className="flex-1 font-extrabold">Your students</h2>
        {[7, 30].map((d) => (
          <button key={d} type="button" onClick={() => setDays(d)} aria-pressed={days === d} className={`min-h-11 rounded-full px-3 text-xs font-bold ${days === d ? "bg-accent text-white" : "border border-border"}`}>
            {d} days
          </button>
        ))}
      </div>
      <div className="grid grid-cols-3 gap-2 text-center">
        {[
          [String(s.students), "students"],
          [String(s.questions), "questions"],
          [pct(s.voiceShare), "by voice"],
        ].map(([v, l]) => (
          <div key={l} className="rounded-2xl bg-surface-2 p-3">
            <div className="text-2xl font-extrabold tabular-nums">{v}</div>
            <div className="text-xs text-muted">{l}</div>
          </div>
        ))}
      </div>

      {weeks && weeks.some((w) => w.reviewed || w.held || w.questions) && <WeekStrip weeks={weeks} />}

      {open.length > 0 && (
        <div className="rounded-[var(--radius-base)] border-2 border-redpen/40 p-3">
          <h3 className="font-extrabold text-redpen">Answers to review ({open.length})</h3>
          <p className="mb-2 text-xs text-muted">A student pressed "Report" on these. Check the answer; if it is wrong, add a note so your AI gets it right next time.</p>
          <ul className="space-y-3">
            {open.map((f) => (
              <li key={f.id} className="rounded-[var(--radius-sm)] bg-surface-2 p-3 text-sm">
                <p className="text-xs font-bold text-muted">
                  {REASON[f.reason] ?? "Reported"} · Student {labelOf(f.student)} · {when(f.at)}
                </p>
                <p className="mt-1 font-semibold">{f.question || "(question not saved)"}</p>
                <details className="mt-1">
                  <summary className="flex min-h-11 cursor-pointer items-center text-xs font-bold text-accent">Show the answer it gave</summary>
                  <p className="mt-1 whitespace-pre-wrap text-[0.85rem] text-muted">{f.answer}</p>
                </details>
                <div className="mt-2 flex gap-2">
                  {onAddNote && f.question && (
                    <button type="button" onClick={() => onAddNote(f.question)} className="min-h-11 rounded-full border border-border bg-card px-3 text-xs font-bold">
                      Add a note
                    </button>
                  )}
                  <button type="button" onClick={() => review(f.id)} className="min-h-11 rounded-full border border-border bg-card px-3 text-xs font-bold">
                    Reviewed
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}

      {s.questions === 0 ? (
        <p className="text-sm text-muted">No questions yet. Share your link, then come back: every question your students ask shows up here (anonymously).</p>
      ) : (
        <>
          <div>
            <h3 className="mb-1 text-xs font-bold uppercase tracking-wider text-muted">Questions per day</h3>
            <div className="flex h-24 items-end gap-1" role="img" aria-label={`Questions per day, last ${s.days} days`}>
              {s.perDay.map((d) => (
                <div key={d.day} className="flex h-full flex-1 flex-col items-center justify-end" title={`${d.day}: ${d.questions}`}>
                  <div className="w-full rounded-t bg-accent" style={{ height: `${(d.questions / max) * 100}%`, minHeight: d.questions ? 3 : 0 }} />
                </div>
              ))}
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="min-w-0">
              <h3 className="mb-1 text-xs font-bold uppercase tracking-wider text-muted">Top topics</h3>
              <ul className="space-y-1 text-sm">
                {s.topics.map((t) => (
                  <li key={t.topic} className="flex justify-between gap-2">
                    <span className="min-w-0 truncate" title={t.topic}>{t.topic}</span>
                    <span className="font-bold tabular-nums">{t.questions}</span>
                  </li>
                ))}
                {!s.topics.length && <li className="text-muted">Not enough data yet.</li>}
              </ul>
            </div>
            <div className="min-w-0">
              <h3 className="mb-1 text-xs font-bold uppercase tracking-wider text-muted">Languages</h3>
              <ul className="space-y-1 text-sm">
                {s.languages.map((l) => (
                  <li key={l.language} className="flex justify-between gap-2">
                    <span>{langName(l.language)}</span>
                    <span className="font-bold tabular-nums">{l.questions}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
          <p className="text-xs text-muted">Your own notes answered {pct(s.ownNoteShare)} of questions.</p>
          <div>
            <H3>Each student</H3>
            <ul className="divide-y divide-border">
              {s.perStudent.map((r) => (
                <StudentLine key={r.label + r.lastAt} r={r} />
              ))}
            </ul>
          </div>
          <div>
            <H3>Your AI said &quot;I&apos;ll check with you&quot;</H3>
            <p className="mb-2 text-xs text-muted">Nothing in your notes covered these. Answer them in class, or add a note.</p>
            {s.gaps.length ? (
              <ul className="space-y-2">
                {s.gaps.map((g) => (
                  <li key={g.at + g.question} className="flex items-start gap-2 rounded-xl bg-surface-2 p-2 text-sm">
                    <span className="min-w-0 flex-1">{g.question}</span>
                    {onAddNote && (
                      <button type="button" onClick={() => onAddNote(g.question)} className="inline-flex min-h-11 shrink-0 items-center rounded-full border border-border bg-card px-3 text-xs font-bold">
                        Add a note
                      </button>
                    )}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-muted">Every question matched a note. 👏</p>
            )}
          </div>
        </>
      )}
      <p className="text-[0.7rem] text-muted">Students are anonymous: you see their questions, never their names or phone numbers.</p>
    </section>
  );
}

function StudentLine({ r }: { r: StudentRow }) {
  return (
    <li className="overflow-hidden py-2">
      <details>
        <summary className="flex min-h-11 min-w-0 cursor-pointer list-none items-center gap-3 text-sm">
          <span className="inline-flex h-9 w-12 shrink-0 items-center justify-center rounded-[var(--radius-sm)] bg-surface-2 font-mono text-xs font-bold">{r.label}</span>
          <span className="min-w-0 flex-1 overflow-hidden">
            <span className="block font-semibold">
              {r.questions} question{r.questions === 1 ? "" : "s"} · {when(r.lastAt)}
            </span>
            {r.weak.length > 0 ? (
              <span className="block truncate text-xs font-bold text-redpen">Stuck on: {r.weak.join(", ")}</span>
            ) : (
              <span className="block truncate text-xs text-muted">{r.topics.join(", ") || "General questions"}</span>
            )}
          </span>
          <span className="text-xs font-bold text-accent">Sessions</span>
        </summary>
        <ul className="mt-2 space-y-1.5 pl-[3.75rem] text-[0.8rem]">
          {r.sessions.map((x) => (
            <li key={x.start}>
              <span className="font-semibold">{when(x.start)}</span>
              <span className="text-muted">
                {" "}
                · {x.minutes} min · {x.questions} question{x.questions === 1 ? "" : "s"}
                {x.voice ? ` (${x.voice} by voice)` : ""}
                {x.topics.length ? ` · ${x.topics.join(", ")}` : ""}
              </span>
              {x.unanswered > 0 && <span className="font-bold text-redpen"> · {x.unanswered} not in your notes</span>}
            </li>
          ))}
        </ul>
      </details>
    </li>
  );
}

const hrs = (h: number | null) => (h === null ? "–" : h < 1 ? `${Math.max(1, Math.round(h * 60))} min` : `${Math.round(h * 10) / 10} h`);
/** This week's checks and the last four weeks (lib/server/pilot-signals.ts). */
function WeekStrip({ weeks }: { weeks: WeekSignals[] }) {
  const w = weeks[0]!;
  return (
    <div className="space-y-2">
      <H3>Your checks this week</H3>
      <div className="grid grid-cols-3 gap-2 text-center">
        {[
          [w.accuracy === null ? "–" : pct(w.accuracy), w.reviewed ? `right, of ${w.reviewed} you checked` : "right (none checked yet)"],
          [String(w.heldWaiting), "waiting for you"],
          [hrs(w.turnaroundHours), "your usual reply time"],
        ].map(([v, l]) => (
          <div key={l} className="rounded-2xl bg-surface-2 p-3">
            <div className="text-2xl font-extrabold tabular-nums">{v}</div>
            <div className="text-xs text-muted">{l}</div>
          </div>
        ))}
      </div>
      <table className="w-full text-left text-xs tabular-nums">
        <thead className="text-muted">
          <tr>
            <th className="font-semibold">Week of</th>
            <th className="font-semibold">Students</th>
            <th className="font-semibold">Questions</th>
            <th className="font-semibold">Right</th>
            <th className="font-semibold">Reported</th>
          </tr>
        </thead>
        <tbody>
          {weeks.map((x) => (
            <tr key={x.week}>
              <td>{new Date(`${x.week}T00:00:00Z`).toLocaleDateString("en-IN", { day: "numeric", month: "short", timeZone: "UTC" })}</td>
              <td>{x.activeStudents}</td>
              <td>{x.questions}</td>
              <td>{x.accuracy === null ? "–" : `${pct(x.accuracy)} of ${x.reviewed}`}</td>
              <td>{x.reported}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="text-xs text-muted">&quot;Right&quot; counts only the answers you checked, so it is not the AI&apos;s accuracy on everything.</p>
    </div>
  );
}
