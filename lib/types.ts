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
  /**
   * "text" (default): answer markdown, then SPEAK_MARKER and a short spoken summary.
   * "voice": a conversational spoken reply FIRST (plain sentences, maths in words, 1-4 short
   * sentences, ends with a question back when teaching), then NOTES_MARKER and optional short
   * markdown notes (key formula / steps) saved to the chat history only. The client streams the
   * spoken part sentence by sentence into TTS so Vigya starts talking within ~1-2 s.
   */
  mode?: "text" | "voice";
}

/** Separates the spoken reply from the optional on-record notes in voice mode. */
export const NOTES_MARKER = "<<NOTES>>";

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
  /** The student spoke a language the app does not speak; `text` is the English fallback (lib/server/stt-free.ts). */
  fallback?: boolean;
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
  /** Imported previous-year questions (content/questions-pyq.json): where they came from. */
  source?: string;
  licence?: string;
  sourceUrl?: string;
  /** "community": typed or OCR'd by third parties, answer key and solution unverified. */
  trust?: "community";
}

export interface Concept {
  id: string;
  subject: Subject;
  unitId: string;
  title: string;
  body: string;
  keyFormulas: string[];
}

/* ------------------------------------------------------------------------------------------
 * Conversation history shared by Text and Voice modes (lib/ui/history.ts persists it on-device).
 * Voice turns are written here so a student can read them later in Text mode.
 * ---------------------------------------------------------------------------------------- */
export interface HistoryItem {
  id: string;
  role: "user" | "assistant";
  /** Markdown shown in Text mode. For voice assistant turns: spoken text + notes. */
  content: string;
  /** Plain text Vigya says (assistant turns). */
  speak?: string;
  via: "text" | "voice";
  image?: string;
  at: number;
  /** Where the answer came from: the teacher's notes (cited), the syllabus notes, or sent to the teacher to check. */
  grounding?: { kind: "own" | "syllabus" | "check" | "held"; sources: string[] };
  /** A spoken turn in a language the app does not speak, shown in English (STTResponse.fallback). */
  heardOther?: boolean;
}

/* ------------------------------------------------------------------------------------------
 * Voice session engine (lib/client/voice-session.ts). Hands-free, full-duplex-feeling loop:
 * listen (VAD) -> STT -> streamed LLM (mode "voice") -> sentence-pipelined streaming TTS,
 * with barge-in: if the student starts talking while Vigya speaks, she stops and listens.
 * ---------------------------------------------------------------------------------------- */
export type VoiceState =
  | "connecting" // asking for mic / warming up
  | "listening" // waiting for the student to speak
  | "hearing" // student is speaking (VAD active)
  | "transcribing"
  | "thinking" // waiting for the first sentence of the reply
  | "speaking" // Vigya is talking (student can interrupt by speaking)
  | "paused" // mic muted by the student
  | "error";

export interface VoiceSessionOptions {
  language: LanguageCode;
  exam?: Exam;
  level?: string;
  /** Prior turns for context (most recent last). */
  history: HistoryItem[];
  onState: (s: VoiceState, detail?: string) => void;
  /** Vigya's mouth level 0..1 per animation frame (drives the avatar). */
  onVigyaLevel: (level: number) => void;
  /** Student mic level 0..1 per frame (drives the listening ring). */
  onUserLevel?: (level: number) => void;
  /** A completed turn, to append to the shared history. */
  onTurn: (item: HistoryItem) => void;
  /** Optional live caption of what Vigya is currently saying (UI may ignore it). */
  onCaption?: (text: string) => void;
  /** Where the current reply comes from (shown in the call as a source line). */
  onGrounding?: (g: NonNullable<HistoryItem["grounding"]>) => void;
  /** Student stopped speaking -> first reply audio, in ms, once per spoken turn. */
  onLatency?: (ms: number) => void;
  /** Student's first name: Vigya greets them by name when the call starts. */
  name?: string;
}

export interface VoiceSession {
  /** Stop everything and release the mic. */
  end(): void;
  /** Stop Vigya mid-sentence and go back to listening. */
  interrupt(): void;
  /** End the student's turn now instead of waiting for silence. */
  sendNow(): void;
  setMuted(muted: boolean): void;
  /** Send typed text into the voice conversation (e.g. a hard-to-say formula). */
  sendText(text: string): void;
}
