// Browser-only, synchronous: the teacher the student chose (lib/ui/teacher.ts writes it). Read by modules that are not
// React components (voice session greeting, the "hmm" clips, the hosted avatar, browser voices, UI strings).
import { DEFAULT_TEACHER_ID, TEACHER_COOKIE, VIGYA_TEACHER, type Teacher } from "../teachers";

export const TEACHER_KEY = "tayyari.teacher";

export function currentTeacher(): Teacher {
  if (typeof window === "undefined") return VIGYA_TEACHER;
  try {
    const raw = localStorage.getItem(TEACHER_KEY);
    const t = raw ? (JSON.parse(raw) as Teacher) : null;
    return t && typeof t.id === "string" && typeof t.name === "string" ? t : VIGYA_TEACHER;
  } catch {
    return VIGYA_TEACHER;
  }
}

/** Vigya (the built-in teacher) is the only one with pre-recorded clips in her voice and the hosted video avatar. */
export const isDefaultTeacher = (t: Teacher = currentTeacher()) => t.id === DEFAULT_TEACHER_ID;

/** Save the choice: localStorage for the UI, a cookie so every API request (also <audio src>) carries it. */
export function saveCurrentTeacher(t: Teacher): void {
  try {
    if (t.id === DEFAULT_TEACHER_ID) localStorage.removeItem(TEACHER_KEY);
    else localStorage.setItem(TEACHER_KEY, JSON.stringify(t));
    document.cookie = `${TEACHER_COOKIE}=${encodeURIComponent(t.id)}; Path=/; Max-Age=${t.id === DEFAULT_TEACHER_ID ? 0 : 31_536_000}; SameSite=Lax`;
    window.dispatchEvent(new Event("tayyari:teacher"));
  } catch {
    /* storage unavailable */
  }
}
