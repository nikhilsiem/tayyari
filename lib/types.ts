// Shared contracts. Every module builds against these; change them only with care.

export const LANGUAGES = [
  { code: "en-IN", name: "English", native: "English" },
  { code: "hi-IN", name: "Hindi", native: "हिन्दी" },
  { code: "ta-IN", name: "Tamil", native: "தமிழ்" },
  { code: "te-IN", name: "Telugu", native: "తెలుగు" },
  { code: "mr-IN", name: "Marathi", native: "मराठी" },
  { code: "bn-IN", name: "Bengali", native: "বাংলা" },
  { code: "kn-IN", name: "Kannada", native: "ಕನ್ನಡ" },
] as const;

export type LanguageCode = (typeof LANGUAGES)[number]["code"];

export type Exam = "jee" | "neet" | "school";
export type Subject = "physics" | "chemistry" | "maths" | "biology";

export interface ChatMessage {
  role: "user" | "assistant" | "system";
  content: string;
  /** Optional data URL (image/jpeg|png) of a photographed question. User messages only. */
  image?: string;
}

/** POST /api/chat request body. */
export interface ChatRequest {
  messages: ChatMessage[];
  language: LanguageCode;
  exam?: Exam;
  /** Learner profile hint, e.g. "Class 11", used to pitch the explanation. */
  level?: string;
}

/**
 * /api/chat responds with a text/plain stream of the answer markdown (LaTeX in $...$ / $$...$$).
 * If no server LLM is configured it responds 503 with JSON { error: "no_server_llm" } and the
 * client falls back to the in-browser model (lib/client/webllm.ts).
 * The answer markdown ends with a line "<<SPEAK>>" followed by a short plain-language spoken
 * summary (no LaTeX, maths read out in words) in the requested language. The UI shows the
 * part before the marker and speaks the part after it.
 */
export const SPEAK_MARKER = "<<SPEAK>>";

/** GET /api/config response: which server-side providers are available. */
export interface ProviderConfig {
  serverLLM: boolean;
  serverSTT: boolean;
  serverTTS: boolean;
  vision: boolean;
}

/** POST /api/tts body. Response: audio/mpeg (MP3) bytes. 503 if not configured. */
export interface TTSRequest {
  text: string;
  language: LanguageCode;
}

/** POST /api/stt: multipart form with field "audio" (webm/wav) and "language". Response: { text } */
export interface STTResponse {
  text: string;
  language?: string;
}

/** Content: see content/*.json (produced by curriculum research). */
export interface Question {
  id: string;
  exam: ("jee" | "neet")[];
  subject: Subject;
  unitId: string;
  topic: string;
  difficulty: 1 | 2 | 3;
  type: "mcq" | "numerical";
  question: string;
  options?: string[];
  answer: string;
  solution: string;
}

export interface Concept {
  id: string;
  subject: Subject;
  unitId: string;
  title: string;
  body: string;
  keyFormulas: string[];
}
