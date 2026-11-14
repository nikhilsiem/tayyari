// Gnani Timbre v3.0 voices (https://docs.gnani.ai/api/TTS/available-voices.md): 13 voices, each speaks all 10 languages.
export type VoiceGender = "female" | "male";
export interface VoiceInfo { name: string; gender: VoiceGender; feel: string }

export const VOICES: readonly VoiceInfo[] = [
  { name: "Vasudha", gender: "female", feel: "Expressive, composed" },
  { name: "Shivani", gender: "female", feel: "Warm, patient" },
  { name: "Lakshmi", gender: "female", feel: "Expressive, energetic" },
  { name: "Kalpana", gender: "female", feel: "Composed, empathetic" },
  { name: "Chetana", gender: "female", feel: "Gentle, empathetic" },
  { name: "Tarika", gender: "female", feel: "Warm, reassuring" },
  { name: "Riyaa", gender: "female", feel: "Confident, lively" },
  { name: "Yashraj", gender: "male", feel: "Warm narrator" },
  { name: "Avinash", gender: "male", feel: "Professional, firm" },
  { name: "Prakash", gender: "male", feel: "Steady, deliberate" },
  { name: "Devansh", gender: "male", feel: "Young, conversational" },
  { name: "Shubham", gender: "male", feel: "Energetic, confident" },
  { name: "Harshad", gender: "male", feel: "Professional, firm" },
];

export const DEFAULT_VOICE = "Vasudha";
export const isVoice = (v: unknown): v is string => typeof v === "string" && VOICES.some((x) => x.name === v);
export const genderOf = (voice: string): VoiceGender => VOICES.find((x) => x.name === voice)?.gender ?? "female";
