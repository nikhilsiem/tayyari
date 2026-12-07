"use client";
// On-device conversations shared by Text and Voice modes (DPDP: nothing leaves the device).
// Many conversations, each auto-titled from its first question. Capped (50 conversations, 200
// items each, only the newest few photos kept). Migrates the old single-chat formats.
// One module-level store, so every screen sees the same data without prop drilling.
import { useSyncExternalStore } from "react";
import type { HistoryItem } from "@/lib/types";

export interface Conversation {
  id: string;
  title: string;
  createdAt: number;
  updatedAt: number;
  /** Mode of the last turn. */
  mode: "text" | "voice";
  items: HistoryItem[];
}

const KEY = "tayyari.conversations.v1";
/** Deleted conversation id -> when, so a signed-in student's deletion reaches their other devices (lib/ui/sync.ts). */
const DELETED_KEY = "tayyari.conversations.deleted";
const LEGACY_KEYS = ["tayyari.history.v1", "tayyari.chat"];
export const MAX_CONVERSATIONS = 50;
export const MAX_ITEMS = 200;
const KEEP_PHOTOS = 6;

export const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);

/** Title from the first user message: first line, trimmed to ~48 chars on a word boundary. */
export function autoTitle(items: HistoryItem[]): string {
  const first = items.find((h) => h.role === "user")?.content ?? items[0]?.content ?? "";
  const line = first.replace(/[$*_`#>]/g, "").split("\n")[0].replace(/\s+/g, " ").trim();
  if (line.length <= 48) return line || "…";
  const cut = line.slice(0, 48);
  const sp = cut.lastIndexOf(" ");
  return (sp > 24 ? cut.slice(0, sp) : cut).replace(/[,.;:!?\s]+$/, "") + "…";
}

const validItem = (x: unknown): x is HistoryItem => {
  const h = x as HistoryItem;
  return !!h && typeof h.id === "string" && (h.role === "user" || h.role === "assistant") && typeof h.content === "string";
};

function fromItems(items: HistoryItem[]): Conversation | null {
  if (!items.length) return null;
  return {
    id: uid(),
    title: autoTitle(items),
    createdAt: items[0].at || Date.now(),
    updatedAt: items[items.length - 1].at || Date.now(),
    mode: items[items.length - 1].via ?? "text",
    items: items.slice(-MAX_ITEMS),
  };
}

function migrate(): Conversation[] {
  const out: Conversation[] = [];
  try {
    const v1 = localStorage.getItem(LEGACY_KEYS[0]);
    if (v1) {
      const arr = JSON.parse(v1) as unknown;
      const c = fromItems(Array.isArray(arr) ? arr.filter(validItem) : []);
      if (c) out.push(c);
    }
    const old = localStorage.getItem(LEGACY_KEYS[1]);
    if (old) {
      const arr = JSON.parse(old) as { id?: string; role?: string; text?: string; speak?: string; error?: boolean }[];
      const now = Date.now();
      const items: HistoryItem[] = (Array.isArray(arr) ? arr : [])
        .filter((m) => m && m.text && !m.error && (m.role === "user" || m.role === "assistant"))
        .map((m, i, a) => ({
          id: m.id || uid(),
          role: m.role as "user" | "assistant",
          content: m.text!,
          ...(m.speak ? { speak: m.speak } : {}),
          via: "text" as const,
          at: now - (a.length - i) * 1000,
        }));
      const c = fromItems(items);
      if (c) out.push(c);
    }
    LEGACY_KEYS.forEach((k) => localStorage.removeItem(k));
  } catch {
    /* corrupt legacy data: start fresh */
  }
  return out;
}

/* ---------------------------------- store ---------------------------------- */

function markDeleted(ids: string[]) {
  if (!ids.length) return;
  const now = Date.now();
  const d = conversations.deleted();
  for (const id of ids) d[id] = now;
  try {
    localStorage.setItem(DELETED_KEY, JSON.stringify(d));
  } catch {
    /* storage unavailable */
  }
}

/** The sync module's listener: skipped when the change came from sync itself. */
let syncListener: (() => void) | null = null;
export function onLocalHistoryChange(l: () => void): () => void {
  syncListener = l;
  listeners.add(l);
  return () => {
    listeners.delete(l);
    if (syncListener === l) syncListener = null;
  };
}

let state: Conversation[] = [];
let loaded = false;
const listeners = new Set<() => void>();
const EMPTY: Conversation[] = [];

function load() {
  if (loaded || typeof window === "undefined") return;
  loaded = true;
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const arr = JSON.parse(raw) as Conversation[];
      state = Array.isArray(arr) ? arr.filter((c) => c && c.id && Array.isArray(c.items)).map((c) => ({ ...c, items: c.items.filter(validItem) })) : [];
    } else {
      state = migrate();
      if (state.length) persist();
    }
  } catch {
    state = [];
  }
  window.addEventListener("storage", (e) => {
    if (e.key !== KEY) return;
    loaded = false;
    load();
    emit();
  });
}

function persist() {
  // Newest photos only: data URLs are big and localStorage is ~5 MB.
  let photos = 0;
  const sorted = [...state].sort((a, b) => b.updatedAt - a.updatedAt).slice(0, MAX_CONVERSATIONS);
  const slim = sorted.map((c) => ({
    ...c,
    items: [...c.items].reverse().map((h) => (h.image && ++photos > KEEP_PHOTOS ? { ...h, image: undefined } : h)).reverse(),
  }));
  try {
    localStorage.setItem(KEY, JSON.stringify(slim));
  } catch {
    try {
      localStorage.setItem(KEY, JSON.stringify(slim.map((c) => ({ ...c, items: c.items.map(({ image: _i, ...h }) => h) }))));
    } catch {
      /* storage unavailable: memory only */
    }
  }
}

function emit() {
  for (const l of listeners) l();
}
function commit(next: Conversation[]) {
  state = next.sort((a, b) => b.updatedAt - a.updatedAt).slice(0, MAX_CONVERSATIONS);
  persist();
  emit();
}

export const conversations = {
  all(): Conversation[] {
    load();
    return state;
  },
  get(id: string | null | undefined): Conversation | undefined {
    load();
    return id ? state.find((c) => c.id === id) : undefined;
  },
  /** Append a turn; creates the conversation if `id` doesn't exist yet. Returns the id. */
  append(id: string, item: HistoryItem): string {
    load();
    const c = state.find((x) => x.id === id);
    if (!c) {
      commit([...state, { id, title: autoTitle([item]), createdAt: item.at, updatedAt: item.at, mode: item.via, items: [item] }]);
    } else {
      const items = [...c.items, item].slice(-MAX_ITEMS);
      const titled = c.title === "…" || (!c.items.some((h) => h.role === "user") && item.role === "user");
      commit(state.map((x) => (x.id === id ? { ...x, items, updatedAt: item.at, mode: item.via, title: titled ? autoTitle(items) : x.title } : x)));
    }
    return id;
  },
  removeItem(id: string, itemId: string) {
    commit(state.map((c) => (c.id === id ? { ...c, items: c.items.filter((h) => h.id !== itemId), updatedAt: Date.now() } : c)));
  },
  rename(id: string, title: string) {
    const t = title.trim().slice(0, 80);
    if (t) commit(state.map((c) => (c.id === id ? { ...c, title: t, updatedAt: Date.now() } : c)));
  },
  remove(id: string) {
    markDeleted([id]);
    commit(state.filter((c) => c.id !== id));
  },
  clearAll() {
    load();
    markDeleted(state.map((c) => c.id));
    commit([]);
  },
  /** Deletions not yet seen by the student's other devices. */
  deleted(): Record<string, number> {
    try {
      return (JSON.parse(localStorage.getItem(DELETED_KEY) ?? "{}") as Record<string, number>) || {};
    } catch {
      return {};
    }
  },
  /** Sync: replace everything with the merged copy (lib/sync-merge.ts) without counting it as a local change. */
  replaceFromSync(list: Conversation[], deleted: Record<string, number>) {
    load();
    try {
      localStorage.setItem(DELETED_KEY, JSON.stringify(deleted));
    } catch {
      /* storage unavailable */
    }
    state = [...list].sort((a, b) => b.updatedAt - a.updatedAt).slice(0, MAX_CONVERSATIONS);
    persist();
    for (const l of listeners) if (l !== syncListener) l();
  },
  /** Demo only: replace everything. */
  seed(list: Conversation[]) {
    load();
    commit(list);
  },
};

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};

/** All conversations, newest first. `ready` is false during SSR / first hydration render. */
export function useConversations(): { list: Conversation[]; ready: boolean } {
  const list = useSyncExternalStore(subscribe, conversations.all, () => EMPTY);
  const ready = useSyncExternalStore(subscribe, () => true, () => false);
  return { list, ready };
}

export function useConversation(id: string | null): Conversation | undefined {
  const { list } = useConversations();
  return id ? list.find((c) => c.id === id) : undefined;
}

/** Clear everything (Settings). */
export function clearHistory() {
  conversations.clearAll();
}

/** "Today" / "Yesterday" / "Earlier" bucket for a timestamp. */
export function dayBucket(at: number, now = Date.now()): "today" | "yesterday" | "earlier" {
  const d = new Date(now);
  d.setHours(0, 0, 0, 0);
  if (at >= d.getTime()) return "today";
  if (at >= d.getTime() - 86400e3) return "yesterday";
  return "earlier";
}
