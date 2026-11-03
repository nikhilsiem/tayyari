// Persona config. Phase 2 adds more teachers by adding entries here.
export interface Persona {
  id: string;
  name: string;
  tagline: string;
  /** Portrait photo shown by the avatar; mouth region (fractions of image size) is animated. */
  portrait: string;
  mouth: { cx: number; cy: number; w: number; h: number };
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
  portrait: "/avatar/vigya.jpg",
  mouth: { cx: 0.5, cy: 0.72, w: 0.16, h: 0.05 },
  sarvamSpeaker: "anushka",
  browserVoiceHints: ["female", "Heera", "Kalpana", "Swara", "Google हिन्दी", "en-IN"],
  subjects: ["physics", "chemistry", "maths", "biology"],
};

export const PERSONAS: Persona[] = [VIGYA];
