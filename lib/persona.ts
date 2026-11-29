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
  /** How the hosted-avatar video frames the portrait (see Avatar's videoFrame). */
  videoFrame?: { size: number; scale: number; eyeX: number; eyeY: number };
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
  // Simli preset face "Zahra" (Trinity-2), the same face the hosted avatar shows. Boxes calibrated at /avatar-lab.
  portrait: "/avatar/vigya-v3.jpg",
  // How Simli frames this face, measured from a live call (1120x1472 stage): 768 px square video, picture at 0.9445
  // video px per picture px, eye midpoint at (371, 282). The still uses it so the picture and the video line up.
  videoFrame: { size: 768, scale: 0.9445, eyeX: 371, eyeY: 282 },
  mouth: { cx: 0.49, cy: 0.467, w: 0.092, h: 0.03 }, // cy = the line between the lips (row 478 of 1024)
  eyes: {
    left: { cx: 0.431, cy: 0.353, w: 0.06, h: 0.024 },
    right: { cx: 0.544, cy: 0.351, w: 0.06, h: 0.024 },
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
