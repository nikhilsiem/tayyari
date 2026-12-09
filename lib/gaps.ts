// Teach the gaps (pure; browser and server). Used by app/api/teachers/[id]/gaps and components/TwinGaps.tsx.
/* ------------------------------------------------------------------------------------------ *
 * Teach the gaps: students' questions the AI answered without the teacher's own notes, grouped so the teacher answers
 * each once (by voice or typing) and the answer becomes cards. The answer is kept under the gap's key, so an answered
 * gap leaves the list and a new answer replaces its cards.
 * ------------------------------------------------------------------------------------------ */

export interface GapEvent {
  question: string;
  confidence: "high" | "medium" | "low" | "none";
  ownNote: boolean;
  at?: string;
  /** The anonymous student (dashboard hash). Absent: each event counts as its own student. */
  student?: string;
}
export interface GapItem {
  key: string;
  question: string;
  /** How many different students asked it (in the window). */
  count: number;
  /** The newest time it was asked. */
  at: string;
}

/** The words of a question, for grouping: case, punctuation and spacing do not matter. */
export const gapText = (q: string): string =>
  q
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();

/** The longest question kept (the dashboard keeps 240 letters). */
export const GAP_MAX = 240;
/**
 * What the tutor sees and what goes into cards: the question with contact details taken out (emails, phone-like
 * runs of 6 or more digits, "my name is X"), cut to GAP_MAX letters. Idempotent, so the key of the shown question is
 * the key of the asked one.
 */
export function gapShown(q: string): string {
  return q
    .replace(/[\w.+-]+@[\w-]+\.[\w.]+/g, "…")
    .replace(/(?:\+?\d[\s-]?){6,}/g, "… ")
    .replace(/\b(my name is|i am|i'm|mera naam)\s+\p{L}+/giu, "$1 …")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, GAP_MAX)
    .trim();
}
const cut = gapShown;

/** A stable key for a question: "gap:" and a 32-bit FNV-1a hash of its words, after the cut to GAP_MAX letters (so the
 *  question shown, sent back by the tutor, has the same key). Same words in any case or punctuation, same key. */
export function gapKey(q: string): string {
  let h = 0x811c9dc5;
  for (const ch of gapText(cut(q))) {
    h ^= ch.codePointAt(0)!;
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return `gap:${h.toString(36)}`;
}

/** A question is a gap when the answer used none of the teacher's own notes (it came from the textbook, or from
 *  nothing) and it has at least two words ("thanks", "hello" and "ok" are not questions to teach). */
export const isGap = (e: GapEvent): boolean => !e.ownNote && gapText(cut(e.question)).split(" ").filter(Boolean).length >= 2;

/**
 * The gaps to teach, asked by the most students first, then newest. One item per question (by gapKey), with the newest wording;
 * questions the teacher already answered (their keys in `answered`) are left out. At most `limit` items.
 */
export function gapQueue(events: GapEvent[], answered: Iterable<string>, limit = 6): GapItem[] {
  const done = new Set(answered);
  const by = new Map<string, GapItem & { who: Set<string> }>();
  events.forEach((e, n) => {
    if (!isGap(e)) return;
    const key = gapKey(e.question);
    if (done.has(key)) return;
    const at = e.at ?? "";
    const who = e.student ?? `#${n}`;
    const g = by.get(key);
    if (!g) by.set(key, { key, question: cut(e.question), count: 1, at, who: new Set([who]) });
    else {
      g.who.add(who);
      g.count = g.who.size;
      if (at > g.at) (g.at = at), (g.question = cut(e.question));
    }
  });
  return [...by.values()]
    .map(({ who: _w, ...g }) => g)
    .sort((a, b) => b.count - a.count || (a.at < b.at ? 1 : a.at > b.at ? -1 : 0))
    .slice(0, Math.max(0, limit));
}
