"use client";
// On the tutor's page: "Teach what your AI missed". Students' questions of the last 30 days that the AI answered without
// the tutor's own notes (lib/gaps.ts gapQueue), most asked first. The tutor answers one by voice or typing, once; the
// answer becomes cards, so the next student who asks gets the tutor's own explanation. An answered question leaves.
import { useCallback, useEffect, useState } from "react";
import VoiceInput from "./VoiceInput";
import { CheckIcon } from "./icons";
import type { GapItem } from "@/lib/gaps";
import type { KnowledgeCard } from "@/lib/twin";
import { cardsChanged, twinApi } from "@/lib/ui/twin-api";

const ago = (at: string) => {
  const d = Math.floor((Date.now() - new Date(at).getTime()) / 86_400_000);
  return d <= 0 ? "today" : d === 1 ? "yesterday" : `${d} days ago`;
};

export default function TwinGaps({ id, editKey }: { id: string; editKey: string }) {
  const [gaps, setGaps] = useState<GapItem[] | null>(null);
  const [open, setOpen] = useState<string | null>(null);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [learned, setLearned] = useState<{ question: string; cards: KnowledgeCard[] } | null>(null);

  const load = useCallback(() => twinApi.gaps(id, editKey).then(setGaps).catch(() => setGaps([])), [id, editKey]);
  useEffect(() => void load(), [load]);

  const teach = async (g: GapItem) => {
    setBusy(true);
    setErr(null);
    try {
      const r = await twinApi.teachGap(id, editKey, g.question, draft);
      setLearned({ question: g.question, cards: r.cards });
      setOpen(null);
      setDraft("");
      cardsChanged();
      await load();
    } catch (e) {
      const m = (e as Error).message;
      setErr(
        m === "too_long" ? "That is very long: shorten it a little." :
        m === "nothing_learned" ? "Your AI could not make a note from that. Say a little more: how you would explain it." :
        m === "too_many_cards" ? "Your AI's notes are full. Delete a few old ones in \"What your AI knows\", then try again." :
        "Could not save right now. Nothing was lost; try again.",
      );
    }
    setBusy(false);
  };

  if (!gaps || (!gaps.length && !learned)) return null;
  return (
    <section className="card space-y-3 p-4" aria-labelledby="twin-gaps-title" id="twin-gaps">
      <div>
        <h2 id="twin-gaps-title" className="font-extrabold">
          Teach what your AI missed {gaps.length > 0 && <span className="text-muted">({gaps.length})</span>}
        </h2>
        <p className="text-sm text-muted">Your students asked these, and your AI had none of your notes for them, so it answered from the textbook. Answer each once, the way you would in class. From then on, students get your explanation.</p>
      </div>
      {learned && (
        <div className="rounded-[var(--radius-sm)] bg-success/10 p-3 text-sm" role="status">
          <p className="flex items-center gap-1.5 font-bold text-success">
            <CheckIcon className="h-4 w-4" /> Your AI learned {learned.cards.length} {learned.cards.length === 1 ? "note" : "notes"} for "{learned.question}"
          </p>
          <ul className="mt-1.5 list-disc space-y-1 pl-5 text-fg">
            {learned.cards.slice(0, 3).map((c) => (
              <li key={c.id}>
                {c.topic && <b>{c.topic}: </b>}
                {c.body.length > 160 ? `${c.body.slice(0, 160)}…` : c.body}
              </li>
            ))}
          </ul>
        </div>
      )}
      <ul className="space-y-2">
        {gaps.map((g) => (
          <li key={g.key} className="rounded-[var(--radius-sm)] border border-border p-3">
            <div className="flex items-start gap-3">
              <div className="min-w-0 flex-1">
                <p className="font-semibold leading-snug">“{g.question}”</p>
                <p className="mt-0.5 text-xs text-muted">
                  {g.count > 1 ? `Asked by ${g.count} students` : "Asked by 1 student"} · {ago(g.at)}
                </p>
              </div>
              {open !== g.key && (
                <button type="button" onClick={() => (setOpen(g.key), setDraft(""), setErr(null))} className="press min-h-11 shrink-0 rounded-full bg-accent-strong px-4 text-sm font-bold text-on-accent">
                  Answer
                </button>
              )}
            </div>
            {open === g.key && (
              <div className="mt-3 space-y-2">
                <div className="flex flex-wrap items-center gap-3">
                  <VoiceInput label="Say your answer" onText={(t) => setDraft((d) => (d.trim() ? `${d.trim()}\n\n${t}` : t))} />
                  <span className="text-xs text-muted">or type</span>
                </div>
                <label className="block">
                  <span className="sr-only">Your answer to: {g.question}</span>
                  <textarea value={draft} onChange={(e) => setDraft(e.target.value)} rows={4} maxLength={8000} placeholder="How you would explain it in class: your example, your trick…" className="block w-full rounded-[var(--radius-sm)] border border-border bg-surface p-3 text-[0.95rem]" />
                </label>
                {err && (
                  <p role="alert" className="text-sm font-semibold text-redpen">
                    {err}
                  </p>
                )}
                <div className="flex gap-2">
                  <button type="button" onClick={() => setOpen(null)} className="press min-h-11 flex-1 rounded-full border border-border text-sm font-semibold">
                    Not now
                  </button>
                  <button type="button" disabled={busy || draft.trim().length < 3} onClick={() => void teach(g)} className="press min-h-11 flex-[2] rounded-full bg-accent-strong text-sm font-bold text-on-accent disabled:opacity-50">
                    {busy ? "Teaching…" : "Teach my AI"}
                  </button>
                </div>
              </div>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}
