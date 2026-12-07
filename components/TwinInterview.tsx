"use client";
// /teach/<id>/interview: about ten questions, answered by voice or typing. Each answer becomes knowledge cards the
// teacher checks right away ("this is what your AI learned"). Any question can be skipped or redone later.
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import KnowledgeCardView from "./KnowledgeCardView";
import VoiceInput from "./VoiceInput";
import { CheckIcon, ChevronLeftIcon } from "./icons";
import { ACCOUNT_KEY, fetchTeacher, ownedTeachers } from "@/lib/ui/teacher";
import { twinApi } from "@/lib/ui/twin-api";
import { INTERVIEW, interviewAsk, type KnowledgeCard } from "@/lib/twin";

const SUBJECT: Record<string, string> = { physics: "Physics", chemistry: "Chemistry", maths: "Maths", biology: "Biology" };

export default function TwinInterview({ id }: { id: string }) {
  const [key, setKey] = useState<string | null | undefined>(undefined);
  const [name, setName] = useState("");
  const [subject, setSubject] = useState("Physics");
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [i, setI] = useState(0);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [learned, setLearned] = useState<KnowledgeCard[] | null>(null);
  const answersRef = useRef<Record<string, string>>({});

  useEffect(() => {
    void (async () => {
      const k = ownedTeachers()[id] ?? ACCOUNT_KEY;
      const t = await fetchTeacher(id, k);
      if (!t || t.notes === undefined) return setKey(null); // the public view has no notes: not the owner
      const a = await twinApi.interview(id, k).catch(() => ({}) as Record<string, string>);
      const first = INTERVIEW.findIndex((q) => !a[q.id]);
      setName(t.name ?? "");
      setSubject(SUBJECT[t.subjects?.[0] ?? ""] ?? "Physics");
      setAnswers(a);
      answersRef.current = a;
      setI(first < 0 ? 0 : first);
      setDraft(a[INTERVIEW[first < 0 ? 0 : first]!.id] ?? "");
      setKey(k); // last: the screen shows only once the saved answers are in
    })();
  }, [id]);

  const q = INTERVIEW[i]!;
  // A new question: its saved answer (if any) in the box. Not on `answers` changes: saving must keep "what it learned".
  answersRef.current = answers;
  useEffect(() => {
    setDraft(answersRef.current[q.id] ?? "");
    setLearned(null);
    setErr(null);
  }, [q.id]);
  const done = useMemo(() => INTERVIEW.filter((x) => answers[x.id]).length, [answers]);

  if (key === undefined) return <p className="page-col px-4 py-10 text-center text-sm text-muted">Loading…</p>;
  if (key === null)
    return (
      <main className="page-col px-4 py-10 text-center text-sm text-muted">
        Only the teacher can do this interview: open it on the device that created the teacher, or sign in with its phone account.{" "}
        <Link href={`/teach/${id}`} className="font-bold text-accent-2">
          Back
        </Link>
      </main>
    );

  const submit = async () => {
    setBusy(true);
    setErr(null);
    try {
      const r = await twinApi.answer(id, key, q.id, draft);
      setAnswers((a) => ({ ...a, [q.id]: draft.trim() }));
      setLearned(r.cards);
    } catch (e) {
      setErr((e as Error).message === "too_long" ? "That answer is very long: split it, or shorten it a little." : "Could not save right now. Check your internet and try again.");
    }
    setBusy(false);
  };
  const next = () => {
    setLearned(null);
    if (i < INTERVIEW.length - 1) setI(i + 1);
  };
  const ask = interviewAsk(q, subject);
  const speak = () => {
    try {
      speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(ask);
      u.lang = "en-IN";
      speechSynthesis.speak(u);
    } catch {
      /* no speech synthesis */
    }
  };

  return (
    <main className="page-col space-y-4 px-4 pb-12 pt-[max(1rem,env(safe-area-inset-top))]">
      <div className="flex items-center gap-2">
        <Link href={`/teach/${id}`} className="press inline-flex h-11 w-11 items-center justify-center rounded-full border border-border bg-card" aria-label="Back">
          <ChevronLeftIcon className="h-5 w-5" />
        </Link>
        <div className="min-w-0">
          <h1 className="text-xl font-extrabold tracking-tight">Teach your AI how you teach</h1>
          <p className="text-sm text-muted">
            {name ? `${name}'s AI learns from your answers. ` : ""}About 10 minutes. Speak the way you do in class: any language.
          </p>
        </div>
      </div>

      <ol className="flex gap-1.5" aria-label={`Question ${i + 1} of ${INTERVIEW.length}, ${done} answered`}>
        {INTERVIEW.map((x, n) => (
          <li key={x.id} className="flex-1">
            <button
              type="button"
              onClick={() => setI(n)}
              aria-label={`Question ${n + 1}${answers[x.id] ? ", answered" : ""}`}
              aria-current={n === i ? "step" : undefined}
              className={`block h-2.5 w-full rounded-full ${n === i ? "bg-accent-strong" : answers[x.id] ? "bg-success" : "bg-surface-3"}`}
            />
          </li>
        ))}
      </ol>

      <section className="card space-y-3 p-4">
        <p className="text-xs font-bold uppercase tracking-wider text-muted">
          Question {i + 1} of {INTERVIEW.length}
          {answers[q.id] && <span className="ml-2 inline-flex items-center gap-1 text-success"><CheckIcon className="h-3.5 w-3.5" /> answered</span>}
        </p>
        <h2 className="text-lg font-extrabold leading-snug">{ask}</h2>
        <p className="text-sm text-muted">{q.hint}</p>
        <button type="button" onClick={speak} className="text-xs font-bold text-accent">
          Read the question aloud
        </button>
        <div className="flex flex-wrap items-center gap-3">
          <VoiceInput onText={(t) => setDraft((d) => (d.trim() ? `${d.trim()}\n\n${t}` : t))} />
          <span className="text-xs text-muted">or type below</span>
        </div>
        <label className="block">
          <span className="sr-only">Your answer</span>
          <textarea value={draft} onChange={(e) => setDraft(e.target.value)} rows={7} maxLength={8000} placeholder="Your answer, in your own words…" className="block w-full rounded-[var(--radius-sm)] border border-border bg-surface p-3 text-[0.95rem]" />
        </label>
        {err && (
          <p role="alert" className="text-sm font-semibold text-redpen">
            {err}
          </p>
        )}
        <div className="flex flex-wrap gap-2">
          <button type="button" disabled={busy || draft.trim().length < 3} onClick={() => void submit()} className="press min-h-12 flex-1 rounded-[var(--radius)] bg-accent-strong px-4 font-extrabold text-on-accent disabled:opacity-50">
            {busy ? "Your AI is learning…" : answers[q.id] && draft.trim() !== answers[q.id] ? "Save the new answer" : "Save answer"}
          </button>
          {i < INTERVIEW.length - 1 && (
            <button type="button" onClick={next} className="press min-h-12 rounded-[var(--radius)] border border-border px-4 font-bold">
              {answers[q.id] ? "Next" : "Skip"}
            </button>
          )}
        </div>
      </section>

      {learned && (
        <section className="card space-y-3 p-4" aria-live="polite">
          <h2 className="font-extrabold">What your AI learned from this answer</h2>
          <p className="text-sm text-muted">Check each card and fix anything it got wrong. Until you confirm them, your AI uses them less and never quotes them as your words.</p>
          {learned.length ? (
            <ul className="space-y-2">
              {learned.map((c) => (
                <KnowledgeCardView
                  key={c.id}
                  card={c}
                  onSave={async (p) => {
                    const up = await twinApi.updateCard(id, key, p);
                    setLearned((l) => l?.map((x) => (x.id === up.id ? up : x)) ?? null);
                  }}
                  onDelete={async (cid) => {
                    await twinApi.deleteCard(id, key, cid);
                    setLearned((l) => l?.filter((x) => x.id !== cid) ?? null);
                  }}
                  onConfirm={async (cid) => {
                    await twinApi.confirm(id, key, [cid]);
                    setLearned((l) => l?.map((x) => (x.id === cid ? { ...x, checked: true, flag: null } : x)) ?? null);
                  }}
                />
              ))}
            </ul>
          ) : (
            <p className="text-sm text-muted">Nothing to keep from this answer. Try adding a little more detail.</p>
          )}
          {learned.some((c) => !c.checked) && (
            <button
              type="button"
              onClick={async () => {
                const ids = learned.filter((c) => !c.checked).map((c) => c.id);
                await twinApi.confirm(id, key, ids).catch(() => alert("Could not save. Try again."));
                setLearned((l) => l?.map((x) => (ids.includes(x.id) ? { ...x, checked: true } : x)) ?? null);
              }}
              className="press min-h-12 w-full rounded-[var(--radius)] bg-success font-extrabold text-white"
            >
              ✓ These are right
            </button>
          )}
          {i < INTERVIEW.length - 1 ? (
            <button type="button" onClick={next} className="press min-h-12 w-full rounded-[var(--radius)] bg-accent-strong font-extrabold text-on-accent">
              Next question
            </button>
          ) : (
            <Link href={`/teach/${id}`} className="press flex min-h-12 w-full items-center justify-center rounded-[var(--radius)] bg-accent-strong font-extrabold text-on-accent">
              Done: back to your dashboard
            </Link>
          )}
        </section>
      )}
    </main>
  );
}
