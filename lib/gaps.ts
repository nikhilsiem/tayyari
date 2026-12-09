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
}
export interface GapItem {
  key: string;
  question: string;
  /** How many times students asked it (in the window). */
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
const cut = (q: string) => q.trim().slice(0, GAP_MAX);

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

/** A question is a gap when the answer used none of the teacher's own notes (it came from the textbook, or from nothing). */
export const isGap = (e: GapEvent): boolean => !e.ownNote && gapText(e.question).length >= 3;

/**
 * The gaps to teach, most asked first, then newest. One item per question (by gapKey), with the newest wording;
 * questions the teacher already answered (their keys in `answered`) are left out. At most `limit` items.
 */
export function gapQueue(events: GapEvent[], answered: Iterable<string>, limit = 6): GapItem[] {
  const done = new Set(answered);
  const by = new Map<string, GapItem>();
  for (const e of events) {
    if (!isGap(e)) continue;
    const key = gapKey(e.question);
    if (done.has(key)) continue;
    const at = e.at ?? "";
    const g = by.get(key);
    if (!g) by.set(key, { key, question: cut(e.question), count: 1, at });
    else {
      g.count++;
      if (at > g.at) (g.at = at), (g.question = cut(e.question));
    }
  }
  return [...by.values()].sort((a, b) => b.count - a.count || (a.at < b.at ? 1 : a.at > b.at ? -1 : 0)).slice(0, Math.max(0, limit));
}
