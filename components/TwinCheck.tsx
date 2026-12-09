"use client";
// On the teacher's page, under the inbox: the cards to look at, most urgent first (lib/twin.ts reviewList).
//   May be wrong (the background check disagrees with the textbook; the AI is not using it meanwhile),
//   Disagrees with another card (both shown: keep one, or both are right), Led to a wrong answer (a corrected or
//   reported answer used it), Still true this year? (year-bound facts), Not checked yet (the AI's summaries).
// Nothing here changes a card by itself: the teacher confirms, edits or deletes.
import { useCallback, useEffect, useMemo, useState } from "react";
import KnowledgeCardView from "./KnowledgeCardView";
import { REVIEW_LABEL, reviewList, type CardKind, type KnowledgeCard, type ReviewItem, type ReviewReason } from "@/lib/twin";
import { cardsChanged, onCardsChanged, twinApi } from "@/lib/ui/twin-api";

const STEP = 5;

const HELP: Record<ReviewReason, string> = {
  wrong: "A check against the standard textbook disagrees with this card. Your AI is not using it until you decide.",
  conflict: "Two of your cards say different things. Keep the right one, or confirm both if they are both right.",
  weak: "An answer that used this card was corrected by you or reported by a student.",
  stale: "This was written for an earlier exam session. Pattern, syllabus and cut-offs change every year.",
  unchecked: "Your AI wrote this from your notes or interview. Until you confirm it, your AI uses it less and never quotes it as your words.",
};

export default function TwinCheck({ id, editKey }: { id: string; editKey: string }) {
  const [cards, setCards] = useState<KnowledgeCard[] | null>(null);
  const [shown, setShown] = useState(STEP);
  const [busy, setBusy] = useState(false);

  const load = useCallback(() => twinApi.cards(id, editKey).then(setCards).catch(() => {}), [id, editKey]);
  useEffect(() => void load(), [load]);
  useEffect(() => onCardsChanged(() => void load()), [load]);

  const items = useMemo(() => reviewList(cards ?? []), [cards]);
  const counts = useMemo(() => {
    const m = new Map<ReviewReason, number>();
    for (const r of items) m.set(r.reason, (m.get(r.reason) ?? 0) + 1);
    return m;
  }, [items]);

  const done = async (f: () => Promise<unknown>) => {
    setBusy(true);
    try {
      await f();
    } catch {
      alert("Could not save. Try again.");
    }
    setBusy(false);
    await load();
    cardsChanged();
  };
  const confirm = (cid: string) => done(() => twinApi.confirm(id, editKey, [cid]));
  const save = (p: { id: string; kind: CardKind; topic: string; body: string }) => done(() => twinApi.updateCard(id, editKey, p));
  const remove = (cid: string) => done(() => twinApi.deleteCard(id, editKey, cid));
  const unchecked = items.filter((r) => r.reason === "unchecked");

  if (!cards || !items.length) return null;
  const urgent = items.length - unchecked.length;
  return (
    <section className="card space-y-3 p-4" aria-labelledby="twin-check-title" id="twin-check">
      <div>
        <h2 id="twin-check-title" className={`font-extrabold ${urgent ? "text-redpen" : ""}`}>
          Check what your AI knows ({items.length})
        </h2>
        <p className="text-sm text-muted">
          {[...counts.entries()].map(([r, n]) => `${REVIEW_LABEL[r]} (${n})`).join(" · ")}
        </p>
      </div>
      <ul className="space-y-3">
        {items.slice(0, shown).map((r) => (
          <Item key={r.card.id} r={r} busy={busy} onConfirm={confirm} onSave={save} onDelete={remove} />
        ))}
      </ul>
      {items.length > shown && (
        <button type="button" onClick={() => setShown((s) => s + STEP * 2)} className="press min-h-11 w-full rounded-full border border-border text-sm font-bold">
          Show more ({items.length - shown})
        </button>
      )}
      {unchecked.length > 1 && (
        <p className="text-xs text-muted">
          Read them first: once confirmed, your AI quotes them as your own words.{" "}
          <button
            type="button"
            disabled={busy}
            onClick={() => {
              if (window.confirm(`Confirm all ${unchecked.length} unchecked cards as right? Only do this if you have read them.`)) void done(() => twinApi.confirm(id, editKey, unchecked.map((r) => r.card.id)));
            }}
            className="font-bold text-accent underline disabled:opacity-50"
          >
            I have read them all: confirm {unchecked.length}
          </button>
        </p>
      )}
    </section>
  );
}

function Item({
  r,
  busy,
  onConfirm,
  onSave,
  onDelete,
}: {
  r: ReviewItem;
  busy: boolean;
  onConfirm: (id: string) => Promise<void>;
  onSave: (p: { id: string; kind: CardKind; topic: string; body: string }) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
}) {
  const note = r.card.flag && (r.reason === "wrong" || r.reason === "conflict") ? r.card.flag.note : "";
  return (
    <li className={`rounded-[var(--radius-sm)] border p-2 ${r.reason === "wrong" || r.reason === "conflict" || r.reason === "weak" ? "border-redpen/40" : "border-border"}`}>
      <p className={`text-xs font-extrabold ${r.reason === "unchecked" || r.reason === "stale" ? "text-accent" : "text-redpen"}`}>
        {REVIEW_LABEL[r.reason]}
        {r.reason === "weak" && r.card.misses > 1 ? ` (${r.card.misses} times)` : ""}
      </p>
      <p className="mb-2 text-xs text-muted">
        {note ? `${note} ` : ""}
        {HELP[r.reason]}
      </p>
      {r.other ? (
        <div className="grid gap-2 md:grid-cols-2">
          <div>
            <p className="mb-1 text-xs font-bold text-muted">New card</p>
            <ul>
              <KnowledgeCardView card={r.card} onSave={onSave} onDelete={onDelete} compact />
            </ul>
            <button type="button" disabled={busy} onClick={() => void onDelete(r.other!.id).then(() => onConfirm(r.card.id))} className="press mt-2 min-h-11 w-full rounded-full bg-success px-3 text-xs font-bold text-white disabled:opacity-50">
              Keep this one, delete the other
            </button>
          </div>
          <div>
            <p className="mb-1 text-xs font-bold text-muted">Your other card</p>
            <ul>
              <KnowledgeCardView card={r.other} onSave={onSave} onDelete={onDelete} compact />
            </ul>
            <button type="button" disabled={busy} onClick={() => void onDelete(r.card.id).then(() => onConfirm(r.other!.id))} className="press mt-2 min-h-11 w-full rounded-full bg-success px-3 text-xs font-bold text-white disabled:opacity-50">
              Keep this one, delete the new one
            </button>
          </div>
          <button type="button" disabled={busy} onClick={() => void onConfirm(r.card.id)} className="press min-h-11 rounded-full border border-border px-3 text-xs font-bold md:col-span-2">
            Both are right
          </button>
        </div>
      ) : (
        <ul>
          <KnowledgeCardView card={r.card} onSave={onSave} onDelete={onDelete} onConfirm={onConfirm} compact />
        </ul>
      )}
    </li>
  );
}
