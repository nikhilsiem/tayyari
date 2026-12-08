"use client";
// On the teacher's page: questions the AI handed to the teacher (reply, and the student gets it in the app), and recent
// AI answers to approve or correct. Every reply, correction and approval also teaches the AI (a Q&A card).
import { useCallback, useEffect, useState } from "react";
import type { Thread } from "@/lib/server/teacher-inbox";
import Markdown from "./Markdown";
import VoiceInput from "./VoiceInput";
import { cardsChanged } from "@/lib/ui/twin-api";

type Box = { asks: Thread[]; held?: Thread[]; answers: Thread[]; done: Thread[] };
type Action = "reply" | "correct" | "approve" | "dismiss";
/** all: the reply also teaches the AI for every student. student: only this student's AI remembers it. */
type Scope = "all" | "student";
const labelOf = (student: string) => student.replace(/[^a-z0-9]/gi, "").slice(0, 4).toUpperCase();
const ago = (iso: string) => {
  const m = Math.round((Date.now() - Date.parse(iso)) / 60_000);
  return m < 60 ? `${Math.max(1, m)} min ago` : m < 1440 ? `${Math.round(m / 60)} h ago` : `${Math.round(m / 1440)} d ago`;
};

export default function TwinInbox({ id, editKey, name }: { id: string; editKey: string; name: string }) {
  const [box, setBox] = useState<Box | null>(null);
  const [showAll, setShowAll] = useState(false);
  /** One line after an action, so the tutor knows where the answer went (the card itself disappears). */
  const [done, setDone] = useState<{ text: string; n: number } | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    if (!done) return;
    const t = setTimeout(() => setDone(null), 5000);
    return () => clearTimeout(t);
  }, [done]);

  const load = useCallback(
    () =>
      fetch(`/api/teachers/${id}/inbox`, { headers: { "x-edit-key": editKey }, cache: "no-store" })
        .then((r) => (r.ok ? (r.json() as Promise<Box>) : null))
        .then((b) => {
          if (b) setBox(b);
          setFailed(!b);
          return b;
        })
        .catch(() => {
          setFailed(true);
          return null;
        }),
    [id, editKey],
  );
  useEffect(() => {
    void load();
    const t = setInterval(load, 30_000);
    return () => clearInterval(t);
  }, [load]);

  const act = async (thread: Thread, action: Action, text = "", scope: Scope = "all") => {
    const r = await fetch(`/api/teachers/${id}/inbox`, { method: "POST", headers: { "x-edit-key": editKey, "Content-Type": "application/json" }, body: JSON.stringify({ id: thread.id, action, text, scope }) });
    if (r.status === 409) {
      // Already handled (another tab, a double tap): show the inbox as it is now, and the banner's count with it.
      const fresh = await load();
      window.dispatchEvent(new CustomEvent("brightor:inbox-changed", { detail: fresh ? { held: fresh.held?.length ?? 0, asks: fresh.asks.length } : null }));
      setDone((d) => ({ text: "Already handled.", n: (d?.n ?? 0) + 1 }));
      return;
    }
    if (!r.ok) throw new Error(String(r.status));
    const who = `student ${labelOf(thread.student)}`;
    // Take the card away now: the action is saved, even if the reload below fails.
    setBox((x) => (x ? { ...x, held: x.held?.filter((h) => h.id !== thread.id), asks: x.asks.filter((h) => h.id !== thread.id) } : x));
    const b = await load();
    const msg =
      action === "dismiss" ? "Skipped." : action === "approve" && thread.kind !== "held" ? "Marked right." : action === "approve" ? `Answer sent to ${who}. It shows on their home screen next time they open the app.` : `Your words were sent to ${who}. They show on their home screen next time they open the app.`;
    setDone((d) => ({ text: msg, n: (d?.n ?? 0) + 1 }));
    // The banner at the top of the page takes the new counts from here, so both change together.
    window.dispatchEvent(new CustomEvent("brightor:inbox-changed", { detail: b ? { held: b.held?.length ?? 0, asks: b.asks.length } : null }));
    cardsChanged();
  };

  if (!box)
    return failed ? (
      <section className="card space-y-2 p-4" aria-labelledby="twin-inbox">
        <h2 id="twin-inbox" className="font-extrabold">Your inbox</h2>
        <p role="alert" className="text-sm font-semibold text-danger">Could not load your inbox. Check your connection.</p>
        <button type="button" onClick={() => void load()} className="press min-h-11 rounded-full border border-border px-4 text-sm font-bold">
          Try again
        </button>
      </section>
    ) : null;
  const answers = showAll ? box.answers : box.answers.slice(0, 3);
  return (
    <section className="card space-y-4 p-4" aria-labelledby="twin-inbox">
      <div>
        <h2 id="twin-inbox" className="scroll-mt-4 font-extrabold">
          Your inbox
        </h2>
        <p role="status" aria-live="polite" key={done?.n} className={done ? "fixed inset-x-4 top-4 z-50 mx-auto max-w-md rounded-[var(--radius)] bg-success px-4 py-3 text-center text-sm font-bold text-white shadow-[var(--shadow)]" : "sr-only"}>{done && `✓ ${done.text}`}</p>
        <p className="text-sm text-muted">Students stay anonymous. What you write here reaches the student in the app and teaches your AI for next time.</p>
      </div>

      {!!box.held?.length && (
        <div>
          <h3 id="twin-held" className="scroll-mt-4 font-extrabold text-redpen">Students waiting for your check ({box.held.length})</h3>
          <p className="mb-2 text-xs text-muted">Your AI wrote these answers. The students have not seen them yet. Send each one as it is, or correct it first.</p>
          <ul className="space-y-3">
            {box.held.map((t) => (
              <ThreadItem key={t.id} t={t} mode="held" name={name} onAct={act} />
            ))}
          </ul>
        </div>
      )}

      <div>
        <h3 className={`font-extrabold ${box.asks.length ? "text-redpen" : ""}`}>Needs you ({box.asks.length})</h3>
        <p className="mb-2 text-xs text-muted">Questions your AI could not answer from your knowledge, or that students sent to you.</p>
        {box.asks.length === 0 ? (
          <p className="rounded-[var(--radius-sm)] bg-surface-2 p-3 text-sm text-muted">Nothing waiting. 👏</p>
        ) : (
          <ul className="space-y-3">
            {box.asks.map((t) => (
              <ThreadItem key={t.id} t={t} mode="ask" name={name} onAct={act} />
            ))}
          </ul>
        )}
      </div>

      <div>
        <h3 className="font-extrabold">Check recent answers ({box.answers.length})</h3>
        <p className="mb-2 text-xs text-muted">Approve what is right and correct what is not. Your correction also goes to that student.</p>
        {box.answers.length === 0 ? (
          <p className="rounded-[var(--radius-sm)] bg-surface-2 p-3 text-sm text-muted">No new answers to check.</p>
        ) : (
          <ul className="space-y-3">
            {answers.map((t) => (
              <ThreadItem key={t.id} t={t} mode="answer" name={name} onAct={act} />
            ))}
          </ul>
        )}
        {box.answers.length > answers.length && (
          <button type="button" onClick={() => setShowAll(true)} className="press mt-2 min-h-11 w-full rounded-full border border-border text-sm font-bold">
            Show all {box.answers.length}
          </button>
        )}
      </div>

      {box.done.length > 0 && (
        <details>
          <summary className="flex min-h-11 cursor-pointer items-center text-sm font-bold text-accent">Recently handled ({box.done.length})</summary>
          <ul className="mt-2 space-y-2 text-sm">
            {box.done.map((t) => (
              <li key={t.id} className="rounded-[var(--radius-sm)] bg-surface-2 p-2">
                <span className="text-xs font-bold text-muted">{t.status === "approved" ? "Approved" : t.status === "corrected" ? "Corrected" : "Replied"} · </span>
                {t.question}
              </li>
            ))}
          </ul>
        </details>
      )}
    </section>
  );
}

function ThreadItem({ t, mode, name, onAct }: { t: Thread; mode: "ask" | "answer" | "held"; name: string; onAct: (t: Thread, a: Action, text?: string, scope?: Scope) => Promise<void> }) {
  const [writing, setWriting] = useState(mode === "ask");
  const [text, setText] = useState("");
  const [scope, setScope] = useState<Scope>("all");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState(false);
  const run = async (a: Action) => {
    setBusy(true);
    setErr(false);
    try {
      await onAct(t, a, text, scope);
    } catch {
      setErr(true);
      setBusy(false);
    }
  };
  return (
    <li className="rounded-[var(--radius-sm)] bg-surface-2 p-3 text-sm">
      <p className="text-xs font-bold text-muted">
        Student {labelOf(t.student)} · {ago(t.at)}
        {t.topic ? ` · ${t.topic}` : ""}
      </p>
      {t.context && (
        <details className="mt-1 text-xs text-muted">
          <summary className="flex min-h-11 cursor-pointer items-center font-bold">Earlier in the chat</summary>
          <p className="whitespace-pre-wrap rounded-lg bg-card p-2">{t.context}</p>
        </details>
      )}
      <p className="mt-1 font-semibold">{t.question}</p>
      {/* eslint-disable-next-line @next/next/no-img-element -- a data URL the student sent */}
      {t.image && <img src={t.image} alt="The photo the student sent" className="mt-2 max-h-80 w-full rounded-lg border border-border object-contain" />}
      {t.answer && (
        <details className="mt-1" open={mode !== "ask"}>
          <summary className="flex min-h-11 cursor-pointer items-center text-xs font-bold text-accent">{mode === "ask" ? "What your AI said" : mode === "held" ? "Your AI's answer (not sent yet)" : `${name}'s AI answered`}</summary>
          <div className="mt-1 max-h-60 overflow-y-auto rounded-lg bg-card p-2 text-[0.85rem]">
            <Markdown text={t.answer} />
          </div>
        </details>
      )}
      {writing ? (
        <div className="mt-2 space-y-2">
          <VoiceInput label={mode === "ask" ? "Speak your reply" : "Speak the correction"} onText={(x) => setText((d) => (d.trim() ? `${d.trim()} ${x}` : x))} />
          <label className="block">
            <span className="sr-only">{mode === "ask" ? "Your reply" : "The right answer"}</span>
            <textarea value={text} onChange={(e) => setText(e.target.value)} rows={4} maxLength={3000} placeholder={mode === "ask" ? "Your reply to the student…" : "The right answer, in your words…"} className="block w-full rounded-lg border border-border bg-card p-2 text-sm" />
          </label>
          <fieldset className="text-xs">
            <legend className="sr-only">Who should your AI remember this for?</legend>
            <div className="flex flex-wrap gap-x-4 gap-y-1">
              <label className="inline-flex min-h-11 items-center gap-1.5 font-semibold">
                <input type="radio" name={`scope-${t.id}`} checked={scope === "all"} onChange={() => setScope("all")} />
                Teach my AI for every student
              </label>
              <label className="inline-flex min-h-11 items-center gap-1.5 font-semibold">
                <input type="radio" name={`scope-${t.id}`} checked={scope === "student"} onChange={() => setScope("student")} />
                Only for this student
              </label>
            </div>
            <p className="text-muted">{scope === "all" ? "Use this for facts and explanations." : "Use this for personal advice (\"revise chapter 6 again\"). The student still gets your reply."}</p>
          </fieldset>
          <div className="flex flex-wrap gap-2">
            <button type="button" disabled={busy || text.trim().length < 2} onClick={() => void run(mode === "ask" ? "reply" : "correct")} className="press min-h-11 rounded-full bg-accent-strong px-4 text-xs font-bold text-on-accent disabled:opacity-50">
              {mode === "ask" ? "Send reply" : "Send correction"}
            </button>
            {mode !== "ask" ? (
              <button type="button" onClick={() => setWriting(false)} className="press min-h-11 rounded-full border border-border px-4 text-xs font-bold">
                Cancel
              </button>
            ) : (
              <button type="button" disabled={busy} onClick={() => void run("dismiss")} className="press min-h-11 rounded-full border border-border px-4 text-xs font-bold">
                No reply needed
              </button>
            )}
          </div>
        </div>
      ) : (
        <div className={`mt-2 flex flex-wrap gap-2 ${mode === "held" ? "sticky bottom-0 z-10 -mx-1 rounded-xl bg-surface-2/95 px-1 py-2 backdrop-blur" : ""}`}>
          <button type="button" disabled={busy} onClick={() => void run("approve")} className="press min-h-11 rounded-full bg-success px-4 text-xs font-bold text-white disabled:opacity-50">
            {mode === "held" ? "✓ Right: send it" : "✓ Right"}
          </button>
          <button type="button" disabled={busy} onClick={() => setWriting(true)} className="press min-h-11 rounded-full border border-redpen/50 px-4 text-xs font-bold text-redpen">
            {mode === "held" ? "Correct, then send" : "Correct it"}
          </button>
          {mode !== "held" && (
            <button type="button" disabled={busy} onClick={() => void run("dismiss")} className="press min-h-11 rounded-full border border-border px-4 text-xs font-bold">
              Skip
            </button>
          )}
        </div>
      )}
      {err && <p role="alert" className="mt-2 rounded-lg bg-danger/10 px-3 py-2 text-sm font-semibold text-danger">Could not save. Check your connection and try again.</p>}
    </li>
  );
}
