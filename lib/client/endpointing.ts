// Turn-taking rules for the streaming STT path (pure; unit-tested in endpointing.test.ts).
//
// Sarvam's server VAD ends an utterance after a short silence (300 ms by default) and then sends the
// final transcript ~130 ms later. A student who pauses mid-thought ("Didi, ... what is Newton's
// second law ... and how it relates to momentum") would be cut off, so the client does not act on the
// first final at once. TurnDetector merges consecutive finals into one turn and decides when to commit:
//   complete   ends with . ? ! or a danda            -> commit after COMPLETE_MS
//   ambiguous  no terminal mark, no hesitation       -> commit after AMBIGUOUS_MS
//   incomplete ends with a comma, "...", a filler (um, uh, hmm), a conjunction, article, preposition
//              or postposition (and, the, of, का, में ...) -> wait INCOMPLETE_MS
// If the transcript is not incomplete the reply can be started speculatively right away (the client
// holds the audio until the commit), so a longer grace period costs nothing when the LLM + TTS need
// ~1 s anyway. Speculation is cancelled if the student keeps talking.

export type Completeness = "complete" | "ambiguous" | "incomplete";

export interface EndpointConfig {
  completeMs: number;
  ambiguousMs: number;
  incompleteMs: number;
  /** After vad.speech_end, how long to wait for transcript.final before giving up on the stream. */
  finalTimeoutMs: number;
  /** Never wait longer than this after the last final, however incomplete it looks. */
  maxHoldMs: number;
  /** Start the reply early when the text does not look incomplete. */
  speculate: boolean;
}

export const DEFAULT_ENDPOINT: EndpointConfig = {
  completeMs: 350,
  ambiguousMs: 700,
  incompleteMs: 1400,
  finalTimeoutMs: 1500,
  maxHoldMs: 2400,
  speculate: true,
};

const TERMINAL = /[.!?।॥؟？。]["'”’)\]]*$/u;
const OPEN_ENDED = /(?:,|;|:|-|–|—|…|\.{2,}|\(|\[|،|、)["'”’]*$/u;

// Fillers, conjunctions, articles, prepositions, auxiliaries and math-dictation operators that a
// finished sentence rarely ends with. English and romanised Hindi first, then Devanagari.
const HESITATION = new Set<string>([
  // fillers (words that can end a finished sentence, like "okay" or "so", are left out on purpose)
  "um", "umm", "uh", "uhh", "uhm", "er", "erm", "hmm", "hm", "mm", "mmm", "ah", "aah", "like", "basically", "actually", "matlab", "yaani", "yani", "toh", "to",
  // conjunctions and subordinators
  "and", "or", "but", "because", "if", "when", "while", "then", "which", "where", "whose", "since", "although", "though", "also", "plus", "minus", "times", "equals", "equal",
  "aur", "ya", "lekin", "par", "magar", "ki", "kyunki", "kyuki", "agar", "jab", "tab", "jo", "jaise", "isliye", "phir",
  // articles, prepositions, auxiliaries
  "the", "a", "an", "of", "in", "on", "at", "for", "with", "by", "from", "into", "onto", "over", "under", "between", "as", "is", "are", "was", "were", "my", "your", "its", "their",
  "ka", "ke", "ko", "se", "mein", "pe", "ye", "yeh", "wo", "woh", "iska", "uska", "mera", "meri", "mere",
  // Devanagari (Hindi, Marathi)
  "तो", "और", "या", "कि", "लेकिन", "पर", "मगर", "का", "की", "के", "को", "से", "में", "मे", "पे", "ये", "यह", "वो", "वह", "जो", "जैसे", "क्योंकि", "अगर", "जब", "तब", "यानी", "मतलब", "फिर", "इसका", "उसका", "मेरा", "मेरी", "मेरे", "अम्म", "उम्म", "हम्म", "आणि", "किंवा", "पण", "च्या", "चा", "ची", "चे", "मध्ये",
  // Tamil, Telugu, Bengali, Kannada: a few common conjunctions
  "மற்றும்", "ஆனால்", "என்று", "அல்லது", "మరియు", "కానీ", "లేదా", "এবং", "কিন্তু", "অথবা", "আর", "ಮತ್ತು", "ಆದರೆ", "ಅಥವಾ",
]);

function lastWord(text: string): string {
  const words = text.toLowerCase().replace(/[^\p{L}\p{N}\p{M}\s'’]+/gu, " ").trim().split(/\s+/);
  return words[words.length - 1] ?? "";
}

export function wordCount(text: string): number {
  return text.trim().split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;
}

/** Does this transcript sound finished? (en/hi tuned; other languages rely mostly on punctuation.) */
export function classifyTranscript(text: string): Completeness {
  const t = text.trim();
  if (!t) return "incomplete";
  if (OPEN_ENDED.test(t)) return "incomplete";
  if (TERMINAL.test(t)) return "complete";
  return HESITATION.has(lastWord(t)) ? "incomplete" : "ambiguous";
}

/** Join consecutive finals of one turn. */
export function joinFinals(parts: readonly string[]): string {
  return parts
    .map((p) => p.trim())
    .filter(Boolean)
    .join(" ");
}

/** Does the text contain something worth sending to the LLM? */
export const hasSpeech = (text: string): boolean => /[\p{L}\p{N}]/u.test(text);

/**
 * REST path (no streaming socket): the pause detector fired and the transcript is back. How much LONGER to wait
 * before replying, if the sentence does not sound finished? `sinceVadEndMs` is how long ago the pause detector fired
 * (transcription time counts, so a slow transcript adds no extra delay). 0 = reply now.
 *   complete   (ends with . ? ! or a danda)                  -> now
 *   ambiguous  (no terminal mark, no hesitation)             -> ambiguousMs after the pause
 *   incomplete (comma, "...", filler, conjunction, article)  -> incompleteMs after the pause
 */
export function restHoldMs(text: string, sinceVadEndMs: number, cfg: EndpointConfig = DEFAULT_ENDPOINT): number {
  const c = classifyTranscript(text);
  const total = c === "complete" ? 0 : c === "ambiguous" ? cfg.ambiguousMs : cfg.incompleteMs;
  return Math.max(0, total - Math.max(0, sinceVadEndMs));
}

export type TurnAction =
  | { action: "none" }
  /** Start the reply now but hold its audio (text does not look incomplete). */
  | { action: "speculate"; text: string; completeness: Completeness }
  /** The turn is over: reply with `text`. `reason` is for logs. */
  | { action: "commit"; text: string; completeness: Completeness; graceMs: number; reason: "grace" | "max_hold" }
  /** Sarvam never delivered a final after speech_end: use `text` (the last partial, maybe empty) or fall back to REST. */
  | { action: "final_timeout"; text: string }
  /** The utterance(s) held nothing but noise. */
  | { action: "empty" };

/**
 * Merges the server's events into turns and says when to speculate/commit. Pure: pass `now` (ms) in.
 * Drive it with speechStart/partial/speechEnd/final from the relay and call poll(now) on a timer
 * (nextDeadline() tells when) and after every event.
 */
export class TurnDetector {
  private finals: string[] = [];
  private speaking = false;
  private awaitingFinalSince: number | null = null;
  private lastPartial = "";
  private lastFinalAt = 0;
  private speculatedText: string | null = null;
  /** A noise-only final ended an utterance and nothing else is pending: poll() reports "empty" once. */
  private emptyPending = false;

  constructor(readonly cfg: EndpointConfig = DEFAULT_ENDPOINT) {}

  reset(): void {
    this.finals = [];
    this.speaking = false;
    this.awaitingFinalSince = null;
    this.lastPartial = "";
    this.lastFinalAt = 0;
    this.speculatedText = null;
    this.emptyPending = false;
  }

  get isSpeaking(): boolean {
    return this.speaking;
  }
  get hasFinals(): boolean {
    return this.finals.length > 0;
  }
  /** Anything in flight (speech, a pending final, or finals waiting for the commit). */
  get active(): boolean {
    return this.speaking || this.awaitingFinalSince !== null || this.finals.length > 0;
  }
  get text(): string {
    return joinFinals(this.finals);
  }
  get partial(): string {
    return this.lastPartial;
  }

  speechStart(): void {
    this.speaking = true;
    this.awaitingFinalSince = null;
    this.lastPartial = "";
    this.speculatedText = null; // the student is still talking: any speculation is stale
    this.emptyPending = false;
  }

  partialText(text: string): void {
    this.lastPartial = text;
    // A partial can arrive without a vad.speech_start (e.g. after a reconnect): treat it as speech.
    if (!this.speaking && this.awaitingFinalSince === null) this.speaking = true;
  }

  speechEnd(now: number): void {
    this.speaking = false;
    this.awaitingFinalSince = now;
  }

  final(text: string, now: number): void {
    this.speaking = false;
    this.awaitingFinalSince = null;
    this.lastPartial = "";
    if (!hasSpeech(text)) {
      this.emptyPending = !this.finals.length;
      return;
    }
    this.finals.push(text.trim());
    this.lastFinalAt = now;
  }

  graceFor(c: Completeness): number {
    return c === "complete" ? this.cfg.completeMs : c === "ambiguous" ? this.cfg.ambiguousMs : this.cfg.incompleteMs;
  }

  /** When poll() will next need to run for a time-based decision, or null. */
  nextDeadline(): number | null {
    if (this.speaking) return null;
    if (this.awaitingFinalSince !== null) return this.awaitingFinalSince + this.cfg.finalTimeoutMs;
    if (!this.finals.length) return null;
    const grace = this.graceFor(classifyTranscript(this.text));
    return this.lastFinalAt + Math.min(grace, this.cfg.maxHoldMs);
  }

  poll(now: number): TurnAction {
    if (this.speaking) return { action: "none" };
    if (this.awaitingFinalSince !== null) {
      if (now - this.awaitingFinalSince >= this.cfg.finalTimeoutMs) {
        const text = joinFinals([...this.finals, this.lastPartial]);
        return { action: "final_timeout", text };
      }
      return { action: "none" };
    }
    if (!this.finals.length) {
      // speech_end + a noise-only final: nothing to say.
      if (this.emptyPending) {
        this.emptyPending = false;
        return { action: "empty" };
      }
      return { action: "none" };
    }
    const text = this.text;
    const completeness = classifyTranscript(text);
    const grace = this.graceFor(completeness);
    const byGrace = now >= this.lastFinalAt + grace;
    const byMax = now >= this.lastFinalAt + this.cfg.maxHoldMs;
    if (byGrace || byMax) return { action: "commit", text, completeness, graceMs: Math.round(now - this.lastFinalAt), reason: byGrace ? "grace" : "max_hold" };
    if (this.cfg.speculate && completeness !== "incomplete" && this.speculatedText !== text) {
      this.speculatedText = text;
      return { action: "speculate", text, completeness };
    }
    return { action: "none" };
  }
}
