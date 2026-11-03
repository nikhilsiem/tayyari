// Persona config. Phase 2 adds more teachers by adding entries here.
/** A region given as fractions of the portrait size (centre x/y, width, height). */
export interface Box { cx: number; cy: number; w: number; h: number }

export interface Persona {
  id: string;
  name: string;
  tagline: string;
  /** Portrait photo shown by the avatar; mouth region (fractions of image size) is animated. */
  portrait: string;
  mouth: { cx: number; cy: number; w: number; h: number };
  /** Optional eye boxes (fractions of image size) used for natural blinks. */
  eyes?: { left: Box; right: Box };
  /** Preferred Sarvam TTS speaker id (female). */
  sarvamSpeaker: string;
  /** Hints used to choose a browser speechSynthesis voice. */
  browserVoiceHints: string[];
  subjects: string[];
}

export const VIGYA: Persona = {
  id: "vigya",
  name: "Vigya",
  tagline: "Your personal tutor for JEE, NEET and school",
  // Placeholder illustration (svg); replace with a consented/AI-generated photo (jpg/png/webp
  // also work) and recalibrate the boxes at /avatar-lab.
  portrait: "/avatar/vigya.svg",
  mouth: { cx: 0.5, cy: 0.546, w: 0.11, h: 0.03 },
  eyes: {
    left: { cx: 0.418, cy: 0.41, w: 0.07, h: 0.024 },
    right: { cx: 0.582, cy: 0.41, w: 0.07, h: 0.024 },
  },
  sarvamSpeaker: "priya",
  browserVoiceHints: ["female", "Heera", "Kalpana", "Swara", "Google हिन्दी", "en-IN"],
  subjects: ["physics", "chemistry", "maths", "biology"],
};

export const PERSONAS: Persona[] = [VIGYA];
