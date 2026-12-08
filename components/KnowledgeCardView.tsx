"use client";
// One knowledge card, readable at a glance, editable in place (the teacher corrects how their AI understood them).
import { useState } from "react";
import { CARD_KIND_LABEL, CARD_KINDS, CARD_LIMITS, CARD_SOURCE_LABEL, examSession, isStale, type CardKind, type KnowledgeCard } from "@/lib/twin";
import { TrashIcon } from "./icons";

export default function KnowledgeCardView({
  card,
  onSave,
  onDelete,
  onConfirm,
  compact = false,
}: {
  card: KnowledgeCard;
  onSave: (patch: { id: string; kind: CardKind; topic: string; body: string }) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
  /** "✓ This is right": shown while the card is unchecked, flagged, out of date or behind a wrong answer. */
  onConfirm?: (id: string) => Promise<void>;
  /** Inside the check list, where the reason is already said above the card. */
  compact?: boolean;
}) {
  const [editing, setEditing] = useState(false);
  const [kind, setKind] = useState<CardKind>(card.kind);
  const [topic, setTopic] = useState(card.topic);
  const [body, setBody] = useState(card.body);
  const [busy, setBusy] = useState(false);
  const always = card.kind === "style" || card.kind === "boundary";
  const stale = isStale(card);
  const needsCheck = !card.checked || !!card.flag || stale || card.misses > 0;

  if (!editing)
    return (
      <li className="rounded-[var(--radius-sm)] bg-surface-2 p-3 text-sm">
        <p className="flex flex-wrap items-center gap-x-2 text-xs font-bold text-muted">
          <span className="rounded-full bg-card px-2 py-0.5 text-fg">{CARD_KIND_LABEL[card.kind]}</span>
          {card.topic && <span className="text-fg">{card.topic}</span>}
          <span>· {CARD_SOURCE_LABEL[card.source]}</span>
          {card.validFor > 0 && <span className={stale ? "text-redpen" : ""}>· For {card.validFor} exams</span>}
          {!compact && !card.checked && !card.flag && <span className="rounded-full border border-border px-2 py-0.5">Not checked yet</span>}
          {!compact && card.misses > 0 && <span className="text-redpen">· Led to {card.misses === 1 ? "a wrong answer" : `${card.misses} wrong answers`}</span>}
        </p>
        {!compact && card.flag && (
          <p className="mt-1.5 rounded-lg bg-redpen/10 p-2 text-xs font-semibold text-redpen">
            {card.flag.kind === "wrong" ? "May be wrong: " : "Disagrees with another of your cards: "}
            {card.flag.note}
            {card.flag.kind === "wrong" && " Your AI is not using this card until you decide."}
          </p>
        )}
        {card.question && <p className="mt-1.5 text-xs font-semibold text-muted">Student asked: {card.question}</p>}
        <p className="mt-1.5 whitespace-pre-wrap">{card.body}</p>
        <div className="mt-2 flex flex-wrap gap-2">
          {onConfirm && needsCheck && (
            <button
              type="button"
              disabled={busy}
              onClick={async () => {
                setBusy(true);
                await onConfirm(card.id).catch(() => alert("Could not save. Try again."));
                setBusy(false);
              }}
              className="press min-h-11 rounded-full bg-success px-3 text-xs font-bold text-white disabled:opacity-50"
            >
              {stale && card.checked && !card.flag ? `✓ Still true for ${examSession()}` : card.flag?.kind === "conflict" ? "✓ Both are right" : "✓ This is right"}
            </button>
          )}
          <button type="button" onClick={() => setEditing(true)} className="press min-h-11 rounded-full border border-border bg-card px-3 text-xs font-bold">
            Edit
          </button>
          <button
            type="button"
            aria-label="Delete this card"
            onClick={() => {
              if (confirm("Delete this card? Your AI will stop using it.")) void onDelete(card.id);
            }}
            className="press inline-flex min-h-11 items-center gap-1 rounded-full border border-border bg-card px-3 text-xs font-bold text-danger"
          >
            <TrashIcon className="h-3.5 w-3.5" /> Delete
          </button>
        </div>
      </li>
    );

  return (
    <li className="rounded-[var(--radius-sm)] border-2 border-accent/40 bg-card p-3 text-sm">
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
        {!(kind === "style" || kind === "boundary") && (
          <label className="text-xs font-bold text-muted">
            Topic
            <input value={topic} maxLength={CARD_LIMITS.topic} onChange={(e) => setTopic(e.target.value)} className="mt-1 block min-h-11 w-full rounded-lg border border-border bg-surface px-2 text-sm text-fg" />
          </label>
        )}
      </div>
      <label className="mt-2 block text-xs font-bold text-muted">
        In your words
        <textarea value={body} maxLength={CARD_LIMITS.body} rows={4} onChange={(e) => setBody(e.target.value)} className="mt-1 block w-full rounded-lg border border-border bg-surface p-2 text-sm text-fg" />
      </label>
      {always && <p className="mt-1 text-xs text-muted">Your AI follows this in every answer.</p>}
      <div className="mt-2 flex gap-2">
        <button
          type="button"
          disabled={busy || body.trim().length < 3}
          onClick={async () => {
            setBusy(true);
            await onSave({ id: card.id, kind, topic: kind === "style" || kind === "boundary" ? "" : topic, body }).catch(() => alert("Could not save. Try again."));
            setBusy(false);
            setEditing(false);
          }}
          className="press min-h-11 rounded-full bg-accent-strong px-4 text-xs font-bold text-on-accent disabled:opacity-50"
        >
          Save
        </button>
        <button type="button" onClick={() => (setEditing(false), setKind(card.kind), setTopic(card.topic), setBody(card.body))} className="press min-h-11 rounded-full border border-border px-4 text-xs font-bold">
          Cancel
        </button>
      </div>
    </li>
  );
}
