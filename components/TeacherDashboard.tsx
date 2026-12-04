"use client";
// The teacher's view of their AI teacher: students, questions per day, topics, languages, and the questions it could not
// ground in any notes ("add a note for this"). Loaded with the teacher's edit key.
import { useEffect, useState } from "react";
import { LANGUAGES } from "@/lib/types";
import type { TeacherStats } from "@/lib/server/teacher-stats";

const langName = (code: string) => LANGUAGES.find((l) => l.code === code)?.name ?? code;
const pct = (x: number) => `${Math.round(x * 100)}%`;

export default function TeacherDashboard({ id, editKey, onAddNote }: { id: string; editKey: string; onAddNote?: (q: string) => void }) {
  const [days, setDays] = useState(7);
  const [s, setS] = useState<TeacherStats | null>(null);
  const [err, setErr] = useState(false);

  useEffect(() => {
    let live = true;
    const load = () =>
      fetch(`/api/teachers/${id}/stats?days=${days}`, { headers: { "x-edit-key": editKey }, cache: "no-store" })
        .then((r) => (r.ok ? (r.json() as Promise<TeacherStats>) : Promise.reject(new Error(String(r.status)))))
        .then((x) => live && (setS(x), setErr(false)))
        .catch(() => live && setErr(true));
    void load();
    const t = setInterval(load, 20_000); // live during a demo
    return () => {
      live = false;
      clearInterval(t);
    };
  }, [id, editKey, days]);

  if (err && !s) return <p className="card p-4 text-sm text-muted">The dashboard could not load right now.</p>;
  if (!s) return <p className="card p-4 text-sm text-muted">Loading your dashboard…</p>;
  const max = Math.max(1, ...s.perDay.map((d) => d.questions));

  return (
    <section className="card space-y-4 p-4">
      <div className="flex items-center gap-2">
        <h2 className="flex-1 font-extrabold">Your students</h2>
        {[7, 30].map((d) => (
          <button key={d} type="button" onClick={() => setDays(d)} aria-pressed={days === d} className={`min-h-9 rounded-full px-3 text-xs font-bold ${days === d ? "bg-accent text-white" : "border border-border"}`}>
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
            <h3 className="mb-1 text-xs font-bold uppercase tracking-wider text-muted">Not covered by any notes</h3>
            {s.gaps.length ? (
              <ul className="space-y-2">
                {s.gaps.map((g) => (
                  <li key={g.at + g.question} className="flex items-start gap-2 rounded-xl bg-surface-2 p-2 text-sm">
                    <span className="min-w-0 flex-1">{g.question}</span>
                    {onAddNote && (
                      <button type="button" onClick={() => onAddNote(g.question)} className="shrink-0 rounded-full border border-border bg-card px-2.5 py-1 text-xs font-bold">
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
