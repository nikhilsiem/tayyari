"use client";
// Practice progress on this device: questions checked per day -> today's count and day streak.
import { useSyncExternalStore } from "react";

const KEY = "tayyari.progress.v1";
type Days = Record<string, { n: number; c: number }>; // date -> attempted, correct
const EVT = "tayyari:progress";

const dayKey = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

function read(): Days {
  try {
    return (JSON.parse(localStorage.getItem(KEY) ?? "{}") as Days) || {};
  } catch {
    return {};
  }
}

export function recordAttempt(correct: boolean) {
  const days = read();
  const k = dayKey(new Date());
  const d = days[k] ?? { n: 0, c: 0 };
  days[k] = { n: d.n + 1, c: d.c + (correct ? 1 : 0) };
  try {
    localStorage.setItem(KEY, JSON.stringify(days));
  } catch {}
  window.dispatchEvent(new Event(EVT));
}

export function seedProgress(days: Days) {
  try {
    localStorage.setItem(KEY, JSON.stringify(days));
  } catch {}
  window.dispatchEvent(new Event(EVT));
}
export { dayKey };

export interface Progress {
  today: number;
  streak: number;
  total: number;
}
let cache: { raw: string | null; v: Progress } = { raw: "", v: { today: 0, streak: 0, total: 0 } };
function snapshot(): Progress {
  let raw: string | null = null;
  try {
    raw = localStorage.getItem(KEY);
  } catch {}
  if (raw === cache.raw) return cache.v;
  const days = read();
  const d = new Date();
  const today = days[dayKey(d)]?.n ?? 0;
  if (!today) d.setDate(d.getDate() - 1); // a streak survives until the end of today
  let streak = 0;
  while (days[dayKey(d)]?.n) {
    streak++;
    d.setDate(d.getDate() - 1);
  }
  const total = Object.values(days).reduce((s, x) => s + x.n, 0);
  cache = { raw, v: { today, streak, total } };
  return cache.v;
}
const ZERO: Progress = { today: 0, streak: 0, total: 0 };
const subscribe = (l: () => void) => {
  window.addEventListener(EVT, l);
  window.addEventListener("storage", l);
  return () => (window.removeEventListener(EVT, l), window.removeEventListener("storage", l));
};
export function useProgress(): Progress {
  return useSyncExternalStore(subscribe, snapshot, () => ZERO);
}
