"use client";
// One on-device conversation shared by Text and Voice modes (DPDP: nothing leaves the device).
// Capped, photo-light (only the newest few photos are kept), migrates the old "tayyari.chat" format.
import { useCallback, useEffect, useRef, useState } from "react";
import type { HistoryItem } from "@/lib/types";

const KEY = "tayyari.history.v1";
const OLD_KEY = "tayyari.chat";
const EVENT = "tayyari:history";
export const HISTORY_CAP = 150;
const KEEP_PHOTOS = 4;

export const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);

interface OldMsg {
  id?: string;
  role?: string;
  text?: string;
  speak?: string;
  error?: boolean;
}

function migrate(): HistoryItem[] {
  try {
    const raw = localStorage.getItem(OLD_KEY);
    if (!raw) return [];
    const old = JSON.parse(raw) as OldMsg[];
    const now = Date.now();
    const items: HistoryItem[] = (Array.isArray(old) ? old : [])
      .filter((m) => m && m.text && !m.error && (m.role === "user" || m.role === "assistant"))
      .map((m, i, arr) => ({
        id: m.id || uid(),
        role: m.role as "user" | "assistant",
        content: m.text!,
        ...(m.speak ? { speak: m.speak } : {}),
        via: "text" as const,
        at: now - (arr.length - i) * 1000,
      }));
    localStorage.removeItem(OLD_KEY);
    return items;
  } catch {
    return [];
  }
}

const valid = (x: unknown): x is HistoryItem => {
  const h = x as HistoryItem;
  return !!h && typeof h.id === "string" && (h.role === "user" || h.role === "assistant") && typeof h.content === "string";
};

export function loadHistory(): HistoryItem[] {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as unknown;
      return Array.isArray(parsed) ? parsed.filter(valid) : [];
    }
    const migrated = migrate();
    if (migrated.length) persist(migrated);
    return migrated;
  } catch {
    return [];
  }
}

function persist(items: HistoryItem[]) {
  let list = items.slice(-HISTORY_CAP);
  // Keep only the newest few photos: data URLs are large and localStorage is ~5 MB.
  let photos = 0;
  list = list
    .slice()
    .reverse()
    .map((h) => (h.image && ++photos > KEEP_PHOTOS ? { ...h, image: undefined } : h))
    .reverse();
  try {
    localStorage.setItem(KEY, JSON.stringify(list));
  } catch {
    try {
      localStorage.setItem(KEY, JSON.stringify(list.map(({ image: _i, ...h }) => h)));
    } catch {
      /* storage full or unavailable: keep in memory only */
    }
  }
}

/** Clear from anywhere (e.g. Settings); every useHistory() instance reloads. */
export function clearHistory() {
  try {
    localStorage.removeItem(KEY);
    localStorage.removeItem(OLD_KEY);
  } catch {}
  window.dispatchEvent(new CustomEvent(EVENT, { detail: "clear" }));
}

export function useHistory() {
  const [items, setItems] = useState<HistoryItem[]>([]);
  const [ready, setReady] = useState(false);
  const loaded = useRef(false);

  useEffect(() => {
    setItems(loadHistory());
    loaded.current = true;
    setReady(true);
    const reload = () => setItems(loadHistory());
    const onStorage = (e: StorageEvent) => e.key === KEY && reload();
    window.addEventListener(EVENT, reload);
    window.addEventListener("storage", onStorage);
    return () => {
      window.removeEventListener(EVENT, reload);
      window.removeEventListener("storage", onStorage);
    };
  }, []);

  useEffect(() => {
    if (loaded.current) persist(items);
  }, [items]);

  const append = useCallback((item: HistoryItem) => setItems((cur) => [...cur, item].slice(-HISTORY_CAP)), []);
  const update = useCallback(
    (id: string, patch: Partial<HistoryItem>) => setItems((cur) => cur.map((h) => (h.id === id ? { ...h, ...patch } : h))),
    [],
  );
  const remove = useCallback((id: string) => setItems((cur) => cur.filter((h) => h.id !== id)), []);
  const reset = useCallback(() => setItems([]), []);

  return { items, ready, append, update, remove, reset };
}
