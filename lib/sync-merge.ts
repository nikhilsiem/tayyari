// Pure merge rules for a signed-in student's data on several devices (chats, practice progress, settings).
// Shared by the browser and the tests; the server stores what the browser sends.
import type { HistoryItem } from "./types";

export interface SyncConversation {
  id: string;
  title: string;
  createdAt: number;
  updatedAt: number;
  mode: "text" | "voice";
  items: HistoryItem[];
}
/** Deleted conversation id -> when. Kept so a deletion on one device is not undone by another. */
export type Tombstones = Record<string, number>;
export interface ConversationsDoc {
  list: SyncConversation[];
  deleted: Tombstones;
}
export type ProgressDays = Record<string, { n: number; c: number }>;
export interface PrefsDoc {
  at: number;
  values: Record<string, unknown>;
}

export const MAX_SYNC_CONVERSATIONS = 50;
const TOMBSTONE_DAYS = 90;

/** Union by id; the copy changed last wins; deletions win over anything older than them. */
export function mergeConversations(a: ConversationsDoc, b: ConversationsDoc, now = Date.now()): ConversationsDoc {
  const deleted: Tombstones = {};
  for (const t of [a.deleted, b.deleted]) for (const [id, at] of Object.entries(t ?? {})) if (now - at < TOMBSTONE_DAYS * 86400e3) deleted[id] = Math.max(deleted[id] ?? 0, at);
  const byId = new Map<string, SyncConversation>();
  for (const c of [...(a.list ?? []), ...(b.list ?? [])]) {
    const cur = byId.get(c.id);
    if (!cur || c.updatedAt > cur.updatedAt || (c.updatedAt === cur.updatedAt && c.items.length > cur.items.length)) byId.set(c.id, c);
  }
  const list = [...byId.values()]
    .filter((c) => !(deleted[c.id] && deleted[c.id] >= c.updatedAt))
    .sort((x, y) => y.updatedAt - x.updatedAt)
    .slice(0, MAX_SYNC_CONVERSATIONS);
  return { list, deleted };
}

/** Per day, the larger count (each device counts its own attempts; a day is rarely split across devices). */
export function mergeProgress(a: ProgressDays, b: ProgressDays): ProgressDays {
  const out: ProgressDays = { ...a };
  for (const [day, v] of Object.entries(b ?? {})) {
    const cur = out[day];
    out[day] = cur ? { n: Math.max(cur.n, v.n), c: Math.max(cur.c, v.c) } : v;
  }
  return out;
}

/** The settings changed last win. */
export function mergePrefs(a: PrefsDoc | null, b: PrefsDoc | null): PrefsDoc | null {
  if (!a) return b;
  if (!b) return a;
  return b.at > a.at ? b : a;
}

/** Photos stay on the device that took them: they are too big to sync. */
export function withoutPhotos(list: SyncConversation[]): SyncConversation[] {
  return list.map((c) => ({ ...c, items: c.items.map(({ image: _i, ...h }) => h) }));
}

/** Put this device's photos back on the merged items (matched by item id). */
export function keepLocalPhotos(merged: SyncConversation[], local: SyncConversation[]): SyncConversation[] {
  const photos = new Map<string, string>();
  for (const c of local) for (const h of c.items) if (h.image) photos.set(h.id, h.image);
  if (!photos.size) return merged;
  return merged.map((c) => ({ ...c, items: c.items.map((h) => (photos.has(h.id) ? { ...h, image: photos.get(h.id) } : h)) }));
}

export const sameJson = (x: unknown, y: unknown) => JSON.stringify(x) === JSON.stringify(y);
