"use client";
// Per-device preferences and profile, stored only in localStorage (DPDP: nothing leaves the device).
import { useCallback, useEffect, useState } from "react";
import { LANGUAGES, type Exam, type LanguageCode } from "@/lib/types";

export interface Profile {
  name: string;
  klass: string; // "9" | "10" | "11" | "12" | "dropper"
  exam: Exam;
  under18: boolean;
  guardianConsent: boolean;
  consentAt: string;
}

const KEYS = { lang: "tayyari.lang", exam: "tayyari.exam", profile: "tayyari.profile" } as const;

function read<T>(key: string): T | null {
  try {
    const v = localStorage.getItem(key);
    return v ? (JSON.parse(v) as T) : null;
  } catch {
    return null;
  }
}
function write(key: string, v: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(v));
    window.dispatchEvent(new Event("tayyari:prefs"));
  } catch {
    /* storage unavailable: keep in memory only */
  }
}

const isLang = (v: unknown): v is LanguageCode => LANGUAGES.some((l) => l.code === v);
const isExam = (v: unknown): v is Exam => v === "jee" || v === "neet" || v === "school";

function guessLang(): LanguageCode {
  const nav = typeof navigator !== "undefined" ? navigator.languages ?? [navigator.language] : [];
  for (const n of nav) {
    const base = n.slice(0, 2);
    const hit = LANGUAGES.find((l) => l.code.startsWith(base));
    if (hit) return hit.code;
  }
  return "en-IN";
}

export function usePrefs() {
  const [lang, setLangState] = useState<LanguageCode>("en-IN");
  const [exam, setExamState] = useState<Exam>("jee");
  const [profile, setProfileState] = useState<Profile | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const load = () => {
      const l = read<string>(KEYS.lang);
      setLangState(isLang(l) ? l : guessLang());
      const e = read<string>(KEYS.exam);
      const p = read<Profile>(KEYS.profile);
      setExamState(isExam(e) ? e : p?.exam ?? "jee");
      setProfileState(p);
      setReady(true);
    };
    load();
    window.addEventListener("tayyari:prefs", load);
    window.addEventListener("storage", load);
    return () => {
      window.removeEventListener("tayyari:prefs", load);
      window.removeEventListener("storage", load);
    };
  }, []);

  useEffect(() => {
    if (ready) document.documentElement.lang = lang.slice(0, 2);
  }, [lang, ready]);

  const setLang = useCallback((l: LanguageCode) => write(KEYS.lang, l), []);
  const setExam = useCallback((e: Exam) => write(KEYS.exam, e), []);
  const setProfile = useCallback((p: Profile) => {
    write(KEYS.profile, p);
    write(KEYS.exam, p.exam);
  }, []);

  return { lang, exam, profile, ready, setLang, setExam, setProfile };
}

export function levelHint(p: Profile | null): string | undefined {
  if (!p) return undefined;
  return p.klass === "dropper" ? "Class 12 passed (repeating for entrance exam)" : `Class ${p.klass}`;
}
