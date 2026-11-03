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
  // AI-generated portrait (no real person). Boxes calibrated at /avatar-lab.
  portrait: "/avatar/vigya.jpg",
  mouth: { cx: 0.523, cy: 0.481, w: 0.17, h: 0.032 },
  eyes: {
    left: { cx: 0.419, cy: 0.326, w: 0.095, h: 0.026 },
    right: { cx: 0.631, cy: 0.326, w: 0.095, h: 0.026 },
  },
  sarvamSpeaker: "priya",
  browserVoiceHints: ["female", "Heera", "Kalpana", "Swara", "Google हिन्दी", "en-IN"],
  subjects: ["physics", "chemistry", "maths", "biology"],
};

export const PERSONAS: Persona[] = [VIGYA];
