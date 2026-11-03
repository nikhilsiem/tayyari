// Persona config. Phase 2 adds more teachers by adding entries here.
import type { LanguageCode } from "./types";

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
  /** @deprecated Use `voice.speaker`. Kept equal to it for older callers. */
  sarvamSpeaker: string;
  /**
   * Sarvam TTS voice (lib/server/sarvam.ts ttsVoice()). Env SARVAM_TTS_MODEL / SARVAM_TTS_SPEAKER /
   * SARVAM_TTS_PACE override these. bulbul:v4-flash accepts only persona ids like
   * `ishita_hi_edtech`, so it uses `v4Speakers` per language; a language mapped to null (Tamil:
   * v4 has no female Tamil voice) falls back to `v4Fallback`.
   */
  voice: PersonaVoice;
  /** Hints used to choose a browser speechSynthesis voice. */
  browserVoiceHints: string[];
  subjects: string[];
}

export interface PersonaVoice {
  model: string;
  speaker: string;
  pace: number;
  v4Speakers: Record<LanguageCode, string | null>;
  v4Fallback: { model: string; speaker: string };
  /** Gnani TTS (free mode, lib/server/gnani.ts). Env GNANI_TTS_VOICE / GNANI_TTS_SPEED override; speed 0.85-1.15. */
  gnani: { model: string; voice: string; speed: number };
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
  sarvamSpeaker: "simran",
  voice: {
    model: "bulbul:v3",
    speaker: "simran",
    pace: 1.15,
    // All ids checked against sarvamai@1.1.14 TextToSpeechSpeaker.
    v4Speakers: {
      "hi-IN": "ishita_hi_edtech",
      "en-IN": "ritu_en_edtech",
      "mr-IN": "ishita_mr_conversational",
      "kn-IN": "chaitra_kn_conversation",
      "te-IN": "kavitha_te_conversation",
      "bn-IN": "roopa_bn_conversational",
      "ta-IN": null,
    },
    v4Fallback: { model: "bulbul:v3", speaker: "simran" },
    // timbre-v3.0 female voices (every voice speaks all 10 languages): Vasudha is a composed e-learning narrator.
    gnani: { model: "timbre-v3.0", voice: "Vasudha", speed: 1.1 },
  },
  browserVoiceHints: ["female", "Heera", "Kalpana", "Swara", "Google हिन्दी", "en-IN"],
  subjects: ["physics", "chemistry", "maths", "biology"],
};

export const PERSONAS: Persona[] = [VIGYA];
