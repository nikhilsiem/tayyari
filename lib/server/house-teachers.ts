// Brightor's own tutors: ORIGINAL, fictional personas built from research on how India's most-watched YouTube
// educators teach (docs/research/Indian YouTube teaching styles.md). Each borrows shared teaching patterns, never a real
// teacher's name, face, voice or catchphrases. Personas and notes live in scripts/house-teachers/<id>.md (JSON front
// matter + "# Heading (p. N)" notes), bundled into ./house-notes.ts by build-notes.mjs; portraits are AI-generated photos of people who do not exist
// (photos.py; portraits.cjs draws the older illustrated fallbacks). Labelled "AI tutor"; they never promise to check with a person.
import type { Box } from "../persona";
import { TRACKS, type Teacher, type TeacherGender, type TeacherSubject, type TeacherTrack } from "../teachers";
import { HOUSE_NOTES, HOUSE_PERSONAS } from "./house-notes";

/** One tutor as written in its .md front matter (minus the portrait look). */
export interface HousePersona {
  id: string;
  name: string;
  gender: TeacherGender;
  tagline: string;
  subjects: TeacherSubject[];
  voice: string;
  tracks: TeacherTrack[];
  /** BCP-47 codes, teaching language first. */
  languages: string[];
  style: string;
  portrait: string;
  /** Mouth and eye boxes measured on the photo by scripts/house-teachers/photos.py (absent: drawn portrait). */
  face?: { mouth: Box; eyes: { left: Box; right: Box } };
}

const MOUTH = { cx: 0.5, cy: 0.633, w: 0.104, h: 0.03 };
const EYES = { left: { cx: 0.43, cy: 0.47, w: 0.057, h: 0.034 }, right: { cx: 0.57, cy: 0.47, w: 0.057, h: 0.034 } };

const COMMON =
  " Help in steps: ask for the student's attempt, then a hint, then one worked step, then the full solution, then a similar problem for them to solve alone. Correct wrong statements clearly and kindly. Motivation in one sentence at most, tied to what the student just did.";

const house = (p: HousePersona): Teacher & { notes: string } => ({
  id: p.id,
  name: p.name,
  gender: p.gender,
  tagline: p.tagline,
  subjects: p.subjects,
  voiceId: p.voice,
  portrait: p.portrait,
  tracks: p.tracks,
  languages: p.languages,
  style: p.style + COMMON, // ours, not user input: may exceed the 600-character cap for created teachers
  mouth: p.face?.mouth ?? MOUTH,
  eyes: p.face?.eyes ?? EYES,
  builtin: false,
  house: true,
  listed: true,
  notes: HOUSE_NOTES[p.id] ?? "",
});

const trackRank = (p: HousePersona) => Math.min(...p.tracks.map((t) => TRACKS.indexOf(t)));

/** Ordered Class 10 → Class 12 → JEE → NEET, then by name. */
export const HOUSE_TEACHERS: (Teacher & { notes: string })[] = [...HOUSE_PERSONAS]
  .sort((a, b) => trackRank(a) - trackRank(b) || a.name.localeCompare(b.name))
  .map(house);

const BY_ID = new Map(HOUSE_TEACHERS.map((t) => [t.id, t]));
export const houseTeacher = (id: string) => BY_ID.get(id) ?? null;
