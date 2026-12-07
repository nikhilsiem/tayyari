"use client";
// The chosen teacher, as React state, plus the teachers this device knows (opened by link) and owns (created here).
import { useCallback, useEffect, useState } from "react";
import { currentTeacher, saveCurrentTeacher } from "@/lib/client/current-teacher";
import { VIGYA_TEACHER, type Teacher } from "@/lib/teachers";

const KNOWN_KEY = "tayyari.knownTeachers";
const OWNED_KEY = "tayyari.ownedTeachers";

function readJson<T>(k: string, d: T): T {
  try {
    const v = localStorage.getItem(k);
    return v ? (JSON.parse(v) as T) : d;
  } catch {
    return d;
  }
}
function writeJson(k: string, v: unknown) {
  try {
    localStorage.setItem(k, JSON.stringify(v));
  } catch {
    /* ignore */
  }
}

export const knownTeacherIds = (): string[] => readJson<string[]>(KNOWN_KEY, []);
export function rememberTeacher(id: string): void {
  const ids = knownTeacherIds().filter((x) => x !== id);
  writeJson(KNOWN_KEY, [id, ...ids].slice(0, 20));
}
export function forgetTeacher(id: string): void {
  writeJson(KNOWN_KEY, knownTeacherIds().filter((x) => x !== id));
  const owned = ownedTeachers();
  delete owned[id];
  writeJson(OWNED_KEY, owned);
  if (currentTeacher().id === id) saveCurrentTeacher(VIGYA_TEACHER);
}

/** Sent as x-edit-key when the signed-in teacher account, not a key on this device, gives access. */
export const ACCOUNT_KEY = "account";

/** id -> edit key, for teachers created on this device. */
export const ownedTeachers = (): Record<string, string> => readJson<Record<string, string>>(OWNED_KEY, {});
export function rememberOwned(id: string, editKey: string): void {
  writeJson(OWNED_KEY, { ...ownedTeachers(), [id]: editKey });
  rememberTeacher(id);
}

export function selectTeacher(t: Teacher): void {
  if (!t.builtin) rememberTeacher(t.id);
  saveCurrentTeacher(t);
}

export async function fetchTeacher(id: string, editKey?: string): Promise<(Teacher & { notes?: string }) | null> {
  const res = await fetch(`/api/teachers/${encodeURIComponent(id)}`, { cache: "no-store", headers: editKey ? { "x-edit-key": editKey } : {} });
  if (!res.ok) return null;
  return ((await res.json()) as { teacher: Teacher & { notes?: string } }).teacher;
}

export async function fetchTeachers(): Promise<Teacher[]> {
  const ids = knownTeacherIds();
  const res = await fetch(`/api/teachers${ids.length ? `?ids=${encodeURIComponent(ids.join(","))}` : ""}`, { cache: "no-store" });
  if (!res.ok) return [VIGYA_TEACHER];
  return ((await res.json()) as { teachers: Teacher[] }).teachers;
}

/** The chosen teacher. Refreshes a created teacher's profile once per page load (name or photo may have changed). */
export function useTeacher(): { teacher: Teacher; ready: boolean; select: (t: Teacher) => void } {
  const [teacher, setTeacher] = useState<Teacher>(VIGYA_TEACHER);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const load = () => setTeacher(currentTeacher());
    load();
    setReady(true);
    const cur = currentTeacher();
    if (!cur.builtin)
      void fetchTeacher(cur.id)
        .then((fresh) => {
          if (fresh && currentTeacher().id === fresh.id) saveCurrentTeacher(fresh);
          else if (!fresh && currentTeacher().id === cur.id) saveCurrentTeacher(VIGYA_TEACHER); // deleted
        })
        .catch(() => {});
    window.addEventListener("tayyari:teacher", load);
    window.addEventListener("storage", load);
    return () => {
      window.removeEventListener("tayyari:teacher", load);
      window.removeEventListener("storage", load);
    };
  }, []);
  const select = useCallback((t: Teacher) => selectTeacher(t), []);
  return { teacher, ready, select };
}
