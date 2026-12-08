"use client";
// On the teacher's page: build the twin (interview, notes into cards) and see, edit and delete everything it knows.
import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import KnowledgeCardView from "./KnowledgeCardView";
import { CARD_KIND_LABEL, CARD_KINDS, INTERVIEW, type CardKind, type KnowledgeCard } from "@/lib/twin";
import { cardsChanged, onCardsChanged, twinApi } from "@/lib/ui/twin-api";

const SHOW_STEP = 12;

export default function TwinKnowledge({ id, editKey, hasNotes }: { id: string; editKey: string; hasNotes: boolean }) {
  const [cards, setCards] = useState<KnowledgeCard[] | null>(null);
  const [answered, setAnswered] = useState(0);
  const [filter, setFilter] = useState<CardKind | "all">("all");
  const [query, setQuery] = useState("");
  const [shown, setShown] = useState(SHOW_STEP);
  const [organising, setOrganising] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const [err, setErr] = useState(false);

  const load = useCallback(async () => {
    try {
      const [c, a] = await Promise.all([twinApi.cards(id, editKey), twinApi.interview(id, editKey)]);
      setCards(c);
      setAnswered(Object.keys(a).length);
      setErr(false);
    } catch {
      setErr(true);
    }
  }, [id, editKey]);
  useEffect(() => void load(), [load]);
  useEffect(() => onCardsChanged(() => void load()), [load]);

  const counts = useMemo(() => {
    const m = new Map<CardKind, number>();
    for (const c of cards ?? []) m.set(c.kind, (m.get(c.kind) ?? 0) + 1);
    return m;
  }, [cards]);
  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return (cards ?? []).filter((c) => (filter === "all" || c.kind === filter) && (!q || `${c.topic} ${c.question} ${c.body}`.toLowerCase().includes(q)));
  }, [cards, filter, query]);

  const organise = async () => {
    if (!confirm("Turn your notes into cards? Cards made from your notes before are replaced (your interview, corrections and replies stay).")) return;
    let from: number | null = 0;
    let added = 0;
    try {
      while (from !== null) {
        setOrganising(from === 0 ? "Reading your notes…" : `Reading your notes… (${added} cards so far)`);
        const r: { added: number; next: number | null; total: number } = await twinApi.fromNotes(id, editKey, from);
        added += r.added;
        if (r.next !== null) setOrganising(`Reading part ${r.next + 1} of ${r.total}… (${added} cards so far)`);
        from = r.next;
      }
      setOrganising(`Done: ${added} cards from your notes.`);
    } catch {
      setOrganising("Could not finish right now: the cards made so far are kept. Try again later.");
    }
    await load();
    cardsChanged();
  };

  const save = async (p: { id: string; kind: CardKind; topic: string; body: string }) => {
    const up = await twinApi.updateCard(id, editKey, p);
    setCards((cs) => cs?.map((c) => (c.id === up.id ? up : c)) ?? null);
    cardsChanged();
  };
  const remove = async (cid: string) => {
    await twinApi.deleteCard(id, editKey, cid);
    setCards((cs) => cs?.filter((c) => c.id !== cid) ?? null);
    cardsChanged();
  };
  const confirmOne = async (cid: string) => {
    await twinApi.confirm(id, editKey, [cid]);
    cardsChanged();
  };

  return (
    <section className="card space-y-4 p-4" aria-labelledby="twin-knowledge">
      <div>
        <h2 id="twin-knowledge" className="font-extrabold">
          What your AI knows
        </h2>
        <p className="text-sm text-muted">Your AI answers from these cards first, in your words. Everything here is yours: edit or delete any card.</p>
      </div>

      <div className="grid gap-2 sm:grid-cols-2">
        <Link href={`/teach/${id}/interview`} className="press flex min-h-14 flex-col justify-center rounded-[var(--radius)] bg-accent-strong px-4 py-2 text-on-accent">
          <span className="font-extrabold">{answered === 0 ? "Start the 10-minute interview" : answered < INTERVIEW.length ? "Continue the interview" : "Redo an interview answer"}</span>
          <span className="text-xs opacity-90">
            {answered}/{INTERVIEW.length} questions answered · by voice or typing
          </span>
        </Link>
        <button type="button" disabled={!hasNotes || (!!organising && organising.startsWith("Reading"))} onClick={() => void organise()} className="press flex min-h-14 flex-col justify-center rounded-[var(--radius)] border border-border-strong/50 px-4 py-2 text-left disabled:opacity-50">
          <span className="font-extrabold">Turn my notes into cards</span>
          <span className="text-xs text-muted">{hasNotes ? "Methods, mistakes, examples and formulas, linked by topic" : "Add notes first (Edit)"}</span>
        </button>
      </div>
      {organising && (
        <p role="status" className="text-sm font-semibold text-accent-strong">
          {organising}
        </p>
      )}

      {err && !cards && <p className="text-sm text-muted">Could not load the cards right now.</p>}
      {cards && (
        <>
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Show cards of kind">
            {(["all", ...CARD_KINDS] as const).map((k) => {
              const n = k === "all" ? cards.length : (counts.get(k) ?? 0);
              if (k !== "all" && !n) return null;
              return (
                <button key={k} type="button" aria-pressed={filter === k} onClick={() => (setFilter(k), setShown(SHOW_STEP))} className={`min-h-11 rounded-full px-3 text-xs font-bold ${filter === k ? "bg-accent text-white" : "border border-border"}`}>
                  {k === "all" ? "All" : CARD_KIND_LABEL[k]} {n}
                </button>
              );
            })}
          </div>
          {cards.length > 6 && (
            <label className="block">
              <span className="sr-only">Search the cards</span>
              <input value={query} onChange={(e) => (setQuery(e.target.value), setShown(SHOW_STEP))} placeholder="Search: a topic or word" className="block min-h-11 w-full rounded-full border border-border bg-surface px-4 text-sm" />
            </label>
          )}
          {cards.length === 0 ? (
            <p className="rounded-[var(--radius-sm)] bg-surface-2 p-3 text-sm text-muted">No cards yet. Start with the interview: your AI learns how you talk, how you explain, and what it must leave to you.</p>
          ) : (
            <ul className="space-y-2">
              {visible.slice(0, shown).map((c) => (
                <KnowledgeCardView key={c.id} card={c} onSave={save} onDelete={remove} onConfirm={confirmOne} />
              ))}
            </ul>
          )}
          {visible.length > shown && (
            <button type="button" onClick={() => setShown((s) => s + SHOW_STEP)} className="press min-h-11 w-full rounded-full border border-border text-sm font-bold">
              Show more ({visible.length - shown})
            </button>
          )}
          {adding ? (
            <AddCard
              onCancel={() => setAdding(false)}
              onAdd={async (c) => {
                const [made] = await twinApi.addCards(id, editKey, [c]);
                if (made) setCards((cs) => [made, ...(cs ?? [])]);
                if (made) cardsChanged();
                setAdding(false);
              }}
            />
          ) : (
            <button type="button" onClick={() => setAdding(true)} className="press min-h-11 w-full rounded-full border border-dashed border-border-strong/60 text-sm font-bold">
              + Add a card yourself
            </button>
          )}
        </>
      )}
    </section>
  );
}

function AddCard({ onAdd, onCancel }: { onAdd: (c: { kind: CardKind; topic: string; body: string }) => Promise<void>; onCancel: () => void }) {
  const [kind, setKind] = useState<CardKind>("method");
  const [topic, setTopic] = useState("");
  const [body, setBody] = useState("");
  const [busy, setBusy] = useState(false);
  const always = kind === "style" || kind === "boundary";
  return (
    <form
      className="space-y-2 rounded-[var(--radius-sm)] border-2 border-accent/40 p-3"
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        await onAdd({ kind, topic: always ? "" : topic, body }).catch(() => alert("Could not add. Try again."));
        setBusy(false);
      }}
    >
      <div className="grid gap-2 sm:grid-cols-2">
        <label className="text-xs font-bold text-muted">
          Kind
          <select value={kind} onChange={(e) => setKind(e.target.value as CardKind)} className="mt-1 block min-h-11 w-full rounded-lg border border-border bg-surface px-2 text-sm text-fg">
            {CARD_KINDS.map((k) => (
              <option key={k} value={k}>
                {CARD_KIND_LABEL[k]}
              </option>
            ))}
          </select>
        </label>
        {!always && (
          <label className="text-xs font-bold text-muted">
            Topic
            <input value={topic} maxLength={80} onChange={(e) => setTopic(e.target.value)} placeholder="Projectile motion" className="mt-1 block min-h-11 w-full rounded-lg border border-border bg-surface px-2 text-sm text-fg" />
          </label>
        )}
      </div>
      <label className="block text-xs font-bold text-muted">
        In your words
        <textarea value={body} maxLength={1500} rows={4} onChange={(e) => setBody(e.target.value)} className="mt-1 block w-full rounded-lg border border-border bg-surface p-2 text-sm text-fg" />
      </label>
      <div className="flex gap-2">
        <button type="submit" disabled={busy || body.trim().length < 3} className="press min-h-11 rounded-full bg-accent-strong px-4 text-xs font-bold text-on-accent disabled:opacity-50">
          Add
        </button>
        <button type="button" onClick={onCancel} className="press min-h-11 rounded-full border border-border px-4 text-xs font-bold">
          Cancel
        </button>
      </div>
    </form>
  );
}
