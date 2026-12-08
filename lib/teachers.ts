// Multi-teacher model, shared by the browser and the server. Vigya is the built-in teacher; teachers create their own
// AI teacher at /teach/new (stored by lib/server/teachers.ts). Everything here is plain data: no I/O.
import { VIGYA, type Box } from "./persona";

export type TeacherGender = "female" | "male";

/** A voice from the catalogue. Gnani timbre-v3.0 voices speak all 10 languages (docs.gnani.ai, Available Voices). */
export interface TeacherVoice {
  id: string;
  label: string;
  gender: TeacherGender;
  /** Short description for the picker. */
  note: string;
  gnani: { model: string; voice: string; speed: number };
  /** Sarvam bulbul:v3 speaker, used only in AI_PROVIDER=sarvam mode. */
  sarvam: string;
}

export const VOICES: TeacherVoice[] = [
  { id: "vasudha", label: "Vasudha", gender: "female", note: "Calm narrator (Vigya's voice)", gnani: { model: "timbre-v3.0", voice: "Vasudha", speed: 1.1 }, sarvam: "simran" },
  { id: "lakshmi", label: "Lakshmi", gender: "female", note: "Warm storyteller", gnani: { model: "timbre-v3.0", voice: "Lakshmi", speed: 1.05 }, sarvam: "priya" },
  { id: "shivani", label: "Shivani", gender: "female", note: "Bright and clear", gnani: { model: "timbre-v3.0", voice: "Shivani", speed: 1.05 }, sarvam: "anushka" },
  { id: "kalpana", label: "Kalpana", gender: "female", note: "Mature and steady", gnani: { model: "timbre-v3.0", voice: "Kalpana", speed: 1.0 }, sarvam: "kavya" },
  { id: "rahulmehta", label: "Rahul", gender: "male", note: "Warm explainer, made for e-learning", gnani: { model: "timbre-v3.0", voice: "Rahulmehta", speed: 1.05 }, sarvam: "rahul" },
  { id: "avinash", label: "Avinash", gender: "male", note: "Calm and captivating", gnani: { model: "timbre-v3.0", voice: "Avinash", speed: 1.05 }, sarvam: "aditya" },
  { id: "vinod", label: "Vinod", gender: "male", note: "Mature, seasoned professor", gnani: { model: "timbre-v3.0", voice: "Vinod", speed: 1.0 }, sarvam: "amit" },
  { id: "mahendra", label: "Mahendra", gender: "male", note: "Young and energetic", gnani: { model: "timbre-v3.0", voice: "Mahendra", speed: 1.1 }, sarvam: "rohan" },
];

export const DEFAULT_VOICE_ID = "vasudha";
export const voiceById = (id: string | undefined): TeacherVoice => VOICES.find((v) => v.id === id) ?? VOICES[0]!;

export const SUBJECTS = ["physics", "chemistry", "maths", "biology"] as const;
export type TeacherSubject = (typeof SUBJECTS)[number];

/** Exam goal a tutor prepares students for. */
export const TRACKS = ["class10", "class12", "jee", "neet"] as const;
export type TeacherTrack = (typeof TRACKS)[number];
export const TRACK_LABELS: Record<TeacherTrack, string> = { class10: "Class 10", class12: "Class 12", jee: "JEE", neet: "NEET" };

/** What the browser needs to show a teacher and what the server needs to prompt and voice them. */
export interface Teacher {
  id: string;
  name: string;
  gender: TeacherGender;
  tagline: string;
  subjects: TeacherSubject[];
  /** How the teacher teaches, in their own words (prompt data, capped). */
  style: string;
  voiceId: string;
  /** Image URL (built-in file, or /api/teachers/<id>/portrait). */
  portrait: string;
  mouth: Box;
  eyes?: { left: Box; right: Box };
  /** Only the built-in Vigya has the hosted (Simli) video avatar and the pre-recorded "hmm" clips in her voice. */
  builtin: boolean;
  /** An original, fictional Brightor tutor (lib/server/house-teachers.ts): labelled "AI tutor", never "replica of",
   * and never promises to check with a real person. */
  house?: boolean;
  /** Exam goals (house tutors). */
  tracks?: TeacherTrack[];
  /** Teaching languages as BCP-47 codes, main one first (house tutors). */
  languages?: string[];
  /** Shown in the public list (built-ins always; created teachers after approval or with TEACHERS_AUTO_LIST=1). */
  listed: boolean;
  /** Only the teacher's batch can use it (they enter a join code once). */
  batchOnly?: boolean;
  /** Characters of uploaded notes (the notes themselves never leave the server). */
  notesChars?: number;
  /** Created teachers without a photo: an initials tile instead of a portrait (photo-optional replicas). */
  noPortrait?: boolean;
  /** When the teacher checks answers before students see them (created teachers; absent = "send"). */
  answerMode?: AnswerMode;
  /** Problems get a hint first, then steps, then the full solution on request. */
  hintsFirst?: boolean;
  createdAt?: string;
}

/* ------------------------------------------------------------------------------------------ *
 * Tutor pilot settings (founder decision, Dec 2026): "training wheels" for month 1, and a batch plan.
 * ------------------------------------------------------------------------------------------ */

/** all: every answer waits for the teacher. unsure: only answers not from the teacher's own checked notes wait.
 *  send: answers go out at once (the teacher can still approve or correct afterwards). */
export const ANSWER_MODES = ["all", "unsure", "send"] as const;
export type AnswerMode = (typeof ANSWER_MODES)[number];
export const ANSWER_MODE_LABEL: Record<AnswerMode, { title: string; note: string }> = {
  all: { title: "I check every answer", note: "Students see an answer only after you approve it. Most work for you." },
  unsure: { title: "I check only when the AI is unsure", note: "Answers from your own notes go out at once; the rest wait for you." },
  send: { title: "Answers go out at once", note: "You can still approve or correct them afterwards." },
};
/** New teachers start here: safe for month 1 without checking everything. */
export const DEFAULT_ANSWER_MODE: AnswerMode = "unsure";

export const PLANS = ["trial", "batch", "ended"] as const;
export type Plan = (typeof PLANS)[number];
export const TRIAL_DAYS = 30;
/** Batch prices being tested in the pilot (Rs per month, batch of up to 40). */
export const BATCH_PRICES = [999, 1499] as const;
export const BATCH_SIZE = 40;

/** What only the owner and the admin see: the plan. Payment is collected by UPI by hand; this only records it. */
export interface TeacherPlan {
  plan: Plan | null;
  trialEndsAt: string | null;
  /** Rs per month agreed for the batch plan. */
  price: number | null;
  /** Paid up to (set by the admin after a UPI payment). */
  paidUntil: string | null;
}

/** Settings a teacher can change themselves. */
export interface TeacherSettings {
  answerMode: AnswerMode;
  hintsFirst: boolean;
}

export function parseSettings(body: unknown): Partial<TeacherSettings> | string {
  if (!body || typeof body !== "object") return "invalid_body";
  const b = body as Record<string, unknown>;
  const out: Partial<TeacherSettings> = {};
  if (b.answerMode !== undefined) {
    if (!ANSWER_MODES.includes(b.answerMode as AnswerMode)) return "invalid_answer_mode";
    out.answerMode = b.answerMode as AnswerMode;
  }
  if (b.hintsFirst !== undefined) {
    if (typeof b.hintsFirst !== "boolean") return "invalid_hints_first";
    out.hintsFirst = b.hintsFirst;
  }
  return Object.keys(out).length ? out : "nothing_to_change";
}

export const DEFAULT_TEACHER_ID = VIGYA.id;

export const VIGYA_TEACHER: Teacher = {
  id: VIGYA.id,
  name: VIGYA.name,
  gender: "female",
  tagline: VIGYA.tagline,
  subjects: ["physics", "chemistry", "maths", "biology"],
  style: "",
  voiceId: DEFAULT_VOICE_ID,
  portrait: VIGYA.portrait,
  mouth: VIGYA.mouth,
  eyes: VIGYA.eyes,
  builtin: true,
  listed: true,
};

export const BUILTIN_TEACHERS: Teacher[] = [VIGYA_TEACHER];

/** Mouth and eye boxes for a typical front-facing, head-and-shoulders photo; the creator adjusts them. */
export const DEFAULT_FACE_BOXES: { mouth: Box; eyes: { left: Box; right: Box } } = {
  mouth: { cx: 0.5, cy: 0.62, w: 0.14, h: 0.035 },
  eyes: { left: { cx: 0.41, cy: 0.44, w: 0.08, h: 0.03 }, right: { cx: 0.59, cy: 0.44, w: 0.08, h: 0.03 } },
};

export const TEACHER_LIMITS = {
  name: 40,
  tagline: 90,
  style: 600,
  notes: 150_000,
  portraitBytes: 400_000,
} as const;

export const TEACHER_COOKIE = "tayyari_teacher";
export const isTeacherId = (v: unknown): v is string => typeof v === "string" && /^[a-z0-9][a-z0-9-]{1,47}$/.test(v);

/** URL-safe id from a name, with a random suffix: "Sharma Sir" -> "sharma-sir-4k2q". */
export function teacherSlug(name: string, rand: () => number = Math.random): string {
  const base =
    name
      .toLowerCase()
      .normalize("NFKD")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 30) || "teacher";
  const suffix = Array.from({ length: 4 }, () => "abcdefghjkmnpqrstuvwxyz23456789"[Math.floor(rand() * 31)]).join("");
  return `${base}-${suffix}`;
}

/** Hints for picking a browser speechSynthesis voice when no server voice exists. */
export function browserVoiceHints(gender: TeacherGender): string[] {
  return gender === "male" ? ["male", "Hemant", "Ravi", "Prabhat", "Google हिन्दी", "en-IN"] : VIGYA.browserVoiceHints;
}

const isBox = (b: unknown): b is Box =>
  !!b && typeof b === "object" && (["cx", "cy", "w", "h"] as const).every((k) => typeof (b as Record<string, unknown>)[k] === "number" && (b as Record<string, number>)[k]! >= 0 && (b as Record<string, number>)[k]! <= 1);

export interface TeacherInput {
  name: string;
  gender: TeacherGender;
  tagline: string;
  subjects: TeacherSubject[];
  style: string;
  voiceId: string;
  mouth: Box;
  eyes?: { left: Box; right: Box };
  /** data:image/jpeg|png|webp;base64,... Optional: without one the teacher shows as an initials tile. "" removes it. */
  portrait?: string;
  notes?: string;
  consent?: boolean;
  declaration?: TwinDeclaration;
}

const clean = (v: unknown, max: number) => (typeof v === "string" ? v.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, "").trim().slice(0, max) : "");

/** Validate a create/update body. `partial` allows missing fields (PATCH). Returns an error code string on failure. */
/** What a teacher agrees to when creating their AI replica (stored with the teacher as CONSENT_VERSION + time). */
export const CONSENT_VERSION = "2026-12-twin-v2";
export const CONSENT_POINTS = [
  "Likeness: this is my own photo and name, or I have the person's written permission to use them (declared above).",
  "Voice: I chose the voice my AI speaks with, and I agree it speaks to my students as my AI replica.",
  "Age: I am 18 or older, and no photo, voice or recording of anyone under 18 is used to make this AI.",
  "Your knowledge: my interview answers, notes, replies and corrections are used only to make my AI answer like me. I can see, edit and delete them, and deleting my AI deletes them at once.",
  "Disclosure: students always see \"AI replica of\" my name, can report any answer or ask me directly, and I can edit or delete my AI at any time.",
] as const;

/** Whose AI this is: the creator's own, or someone else's with their written permission. */
export type TwinDeclaration = { kind: "self" } | { kind: "permission"; from: string };

export function parseTeacherInput(body: unknown, partial = false): Partial<TeacherInput> | string {
  if (!body || typeof body !== "object") return "invalid_body";
  const b = body as Record<string, unknown>;
  const out: Partial<TeacherInput> = {};
  if (b.name !== undefined || !partial) {
    out.name = clean(b.name, TEACHER_LIMITS.name);
    if (out.name.length < 2) return "invalid_name";
  }
  if (b.gender !== undefined || !partial) {
    if (b.gender !== "female" && b.gender !== "male") return "invalid_gender";
    out.gender = b.gender;
  }
  if (b.tagline !== undefined || !partial) out.tagline = clean(b.tagline, TEACHER_LIMITS.tagline);
  if (b.style !== undefined || !partial) out.style = clean(b.style, TEACHER_LIMITS.style);
  if (b.subjects !== undefined || !partial) {
    const s = Array.isArray(b.subjects) ? b.subjects.filter((x): x is TeacherSubject => SUBJECTS.includes(x as TeacherSubject)) : [];
    if (!s.length) return "invalid_subjects";
    out.subjects = [...new Set(s)];
  }
  if (b.voiceId !== undefined || !partial) {
    if (!VOICES.some((v) => v.id === b.voiceId)) return "invalid_voice";
    out.voiceId = b.voiceId as string;
  }
  if (b.mouth !== undefined || !partial) {
    // Without a photo there is no mouth to find: the default box is kept for a photo added later.
    if (b.mouth === undefined && !partial) out.mouth = DEFAULT_FACE_BOXES.mouth;
    else if (!isBox(b.mouth)) return "invalid_mouth";
    else out.mouth = b.mouth;
  }
  if (b.eyes !== undefined && b.eyes !== null) {
    const e = b.eyes as Record<string, unknown>;
    if (!isBox(e.left) || !isBox(e.right)) return "invalid_eyes";
    out.eyes = { left: e.left, right: e.right };
  }
  if (b.portrait === "" || b.portrait === null || (b.portrait === undefined && !partial)) {
    // Photo-optional: a tutor can be shown by name only (founder decision, "photo optional").
    if (b.portrait !== undefined || !partial) out.portrait = "";
  } else if (b.portrait !== undefined) {
    if (typeof b.portrait !== "string" || !/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(b.portrait)) return "invalid_portrait";
    if (Math.floor(((b.portrait.length - b.portrait.indexOf(",") - 1) * 3) / 4) > TEACHER_LIMITS.portraitBytes) return "portrait_too_large";
    out.portrait = b.portrait;
  }
  if (b.notes !== undefined) {
    if (typeof b.notes !== "string") return "invalid_notes";
    out.notes = b.notes.replace(/\r\n?/g, "\n").slice(0, TEACHER_LIMITS.notes);
  }
  if (!partial) {
    if (b.consent !== true) return "consent_required";
    out.consent = true;
    // Whose AI this is (TwinCafe-style declaration): required on create.
    const d = b.declaration as { kind?: unknown; from?: unknown } | undefined;
    if (d?.kind === "self") out.declaration = { kind: "self" };
    else if (d?.kind === "permission" && typeof d.from === "string" && d.from.trim().length >= 2) out.declaration = { kind: "permission", from: d.from.trim().slice(0, 80) };
    else return "declaration_required";
  }
  return out;
}

/** Up to two initials for a teacher shown without a photo: "Sharma Sir" -> "SS", "Dr. Anita Verma" -> "AV". */
export function teacherInitials(name: string): string {
  const words = name.replace(/\b(dr|mr|mrs|ms|prof)\.?\s+/gi, "").split(/\s+/).filter((w) => /\p{L}/u.test(w));
  return (words.length > 1 ? words[0]![0]! + words[words.length - 1]![0]! : (words[0] ?? "?").slice(0, 2)).toUpperCase();
}
