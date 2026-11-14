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

export type Mode = "text" | "voice";
export type Theme = "system" | "light" | "dark";

const KEYS = {
  lang: "tayyari.lang",
  exam: "tayyari.exam",
  profile: "tayyari.profile",
  mode: "tayyari.mode",
  readAloud: "tayyari.readAloud",
  theme: "tayyari.theme",
  teacher: "tayyari.teacher",
} as const;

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
  const [mode, setModeState] = useState<Mode>("voice");
  const [readAloud, setReadAloudState] = useState(true);
  const [theme, setThemeState] = useState<Theme>("system");
  const [teacher, setTeacherState] = useState<string>("vigya");
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const load = () => {
      const l = read<string>(KEYS.lang);
      setLangState(isLang(l) ? l : guessLang());
      const e = read<string>(KEYS.exam);
      const p = read<Profile>(KEYS.profile);
      setExamState(isExam(e) ? e : p?.exam ?? "jee");
      setProfileState(p);
      const m = read<string>(KEYS.mode);
      setModeState(m === "text" || m === "voice" ? m : "voice");
      setReadAloudState(read<boolean>(KEYS.readAloud) ?? true);
      const th = read<string>(KEYS.theme);
      setThemeState(th === "light" || th === "dark" ? th : "system");
      const tc = read<string>(KEYS.teacher);
      setTeacherState(typeof tc === "string" && /^(vigya|T-[A-Z0-9]{8})$/.test(tc) ? tc : "vigya");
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

  const setTeacher = useCallback((id: string) => write(KEYS.teacher, id), []);
  const setMode = useCallback((m: Mode) => write(KEYS.mode, m), []);
  const setReadAloud = useCallback((v: boolean) => write(KEYS.readAloud, v), []);
  const setTheme = useCallback((th: Theme) => {
    write(KEYS.theme, th);
    applyTheme(th);
  }, []);

  return { lang, exam, profile, mode, readAloud, theme, teacher, ready, setLang, setExam, setProfile, setMode, setReadAloud, setTheme, setTeacher };
}

export function applyTheme(th: Theme) {
  const el = document.documentElement;
  if (th === "system") el.removeAttribute("data-theme");
  else el.setAttribute("data-theme", th);
}


/** Small per-device counters/flags (first-run primer, hint impressions). */
export function readFlag(key: string): number {
  try {
    return Number(localStorage.getItem("tayyari.flag." + key) ?? 0) || 0;
  } catch {
    return 0;
  }
}
export function writeFlag(key: string, v: number) {
  try {
    localStorage.setItem("tayyari.flag." + key, String(v));
  } catch {
    /* ignore */
  }
}

export function levelHint(p: Profile | null): string | undefined {
  if (!p) return undefined;
  return p.klass === "dropper" ? "Class 12 passed (repeating for entrance exam)" : `Class ${p.klass}`;
}
