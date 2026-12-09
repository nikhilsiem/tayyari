"use client";
// Browser calls for a teacher's twin (knowledge cards, interview, notes). `key` is the edit key, or ACCOUNT_KEY.
import type { GapItem } from "@/lib/gaps";
import type { CardInput, KnowledgeCard } from "@/lib/twin";

const h = (key: string) => ({ "x-edit-key": key, "Content-Type": "application/json" });

async function json<T>(r: Response): Promise<T> {
  const j = (await r.json().catch(() => ({}))) as T & { error?: string };
  if (!r.ok) throw new Error(j.error ?? String(r.status));
  return j;
}

/** The teacher's cards changed in one part of the page (check list, card list, inbox): the others reload. */
export const cardsChanged = () => window.dispatchEvent(new Event("brightor:cards"));
export const onCardsChanged = (f: () => void) => {
  window.addEventListener("brightor:cards", f);
  return () => window.removeEventListener("brightor:cards", f);
};

export const twinApi = {
  gaps: (id: string, key: string) => fetch(`/api/teachers/${id}/gaps`, { headers: h(key), cache: "no-store" }).then((r) => json<{ gaps: GapItem[] }>(r)).then((j) => j.gaps),
  teachGap: (id: string, key: string, question: string, answer: string) =>
    fetch(`/api/teachers/${id}/gaps`, { method: "POST", headers: h(key), body: JSON.stringify({ question, answer }) }).then((r) => json<{ key: string; cards: KnowledgeCard[]; usedModel: boolean }>(r)),
  confirm: (id: string, key: string, ids: string[]) =>
    fetch(`/api/teachers/${id}/knowledge`, { method: "PATCH", headers: h(key), body: JSON.stringify({ confirm: ids }) }).then((r) => json<{ confirmed: number }>(r)).then((j) => j.confirmed),
  cards: (id: string, key: string) => fetch(`/api/teachers/${id}/knowledge`, { headers: h(key), cache: "no-store" }).then((r) => json<{ cards: KnowledgeCard[] }>(r)).then((j) => j.cards),
  addCards: (id: string, key: string, cards: CardInput[]) =>
    fetch(`/api/teachers/${id}/knowledge`, { method: "POST", headers: h(key), body: JSON.stringify({ cards }) }).then((r) => json<{ cards: KnowledgeCard[] }>(r)).then((j) => j.cards),
  updateCard: (id: string, key: string, card: Partial<CardInput> & { id: string }) =>
    fetch(`/api/teachers/${id}/knowledge`, { method: "PATCH", headers: h(key), body: JSON.stringify(card) }).then((r) => json<{ card: KnowledgeCard }>(r)).then((j) => j.card),
  deleteCard: (id: string, key: string, cardId: string) => fetch(`/api/teachers/${id}/knowledge`, { method: "DELETE", headers: h(key), body: JSON.stringify({ id: cardId }) }).then((r) => json<{ ok: boolean }>(r)),
  interview: (id: string, key: string) => fetch(`/api/teachers/${id}/interview`, { headers: h(key), cache: "no-store" }).then((r) => json<{ answers: Record<string, string> }>(r)).then((j) => j.answers),
  answer: (id: string, key: string, qid: string, answer: string) =>
    fetch(`/api/teachers/${id}/interview`, { method: "POST", headers: h(key), body: JSON.stringify({ qid, answer }) }).then((r) => json<{ cards: KnowledgeCard[]; usedModel: boolean }>(r)),
  fromNotes: (id: string, key: string, from: number) =>
    fetch(`/api/teachers/${id}/knowledge/from-notes`, { method: "POST", headers: h(key), body: JSON.stringify({ from }) }).then((r) => json<{ added: number; next: number | null; total: number }>(r)),
};
