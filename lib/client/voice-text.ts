// Isomorphic, pure helpers for voice mode: split a streaming voice reply into speakable sentences
// and stop at NOTES_MARKER. Used by lib/client/voice-session.ts; unit-tested in voice-text.test.ts.
import { NOTES_MARKER, type ChatMessage, type HistoryItem, type LanguageCode } from "../types";
import { sanitizeSpoken, splitNotes } from "../prompts";

export interface SplitterOptions {
  /** Sentences shorter than this are merged with the next one (default 12). */
  minChars?: number;
  /** Same, for the FIRST piece of a reply only (default = minChars): a short opener ("Haan, sahi!") may go to TTS at once. */
  firstMinChars?: number;
  /** Hard cap per piece; longer runs are cut at a comma or space (default 220). */
  maxChars?: number;
  /** Spoken language: lets the cleaner say "=" and "×" as words in that language. */
  language?: LanguageCode;
}

const TERMINATORS = new Set([".", "?", "!", "।", "॥"]);
const CLOSERS = new Set(['"', "'", ")", "”", "’"]);

/**
 * Index just past the sentence boundary at or after `from`, or -1 if none is known yet.
 * "." only ends a sentence when followed by whitespace (so 9.8 and e.g. stay whole); other
 * terminators end it when anything follows. At the end of the text the boundary is only
 * certain when `final`.
 */
export function findBoundary(s: string, from: number, final = false): number {
  for (let i = from; i < s.length; i++) {
    const ch = s[i]!;
    if (ch === "\n") return i + 1;
    if (!TERMINATORS.has(ch)) continue;
    let j = i + 1;
    while (j < s.length && (TERMINATORS.has(s[j]!) || CLOSERS.has(s[j]!))) j++;
    if (j >= s.length) return final ? s.length : -1;
    if (ch !== "." || /\s/.test(s[j]!)) return j;
    i = j - 1;
  }
  return -1;
}

const speakable = (s: string) => /[\p{L}\p{N}]/u.test(s);
const tidy = (s: string) => s.replace(/\s+/g, " ").trim();

/** Streaming sentence splitter: push() text as it arrives, flush() at the end. */
export function createSentenceSplitter(opts: SplitterOptions = {}) {
  const minChars = opts.minChars ?? 12;
  const maxChars = opts.maxChars ?? 220;
  let buf = "";
  let emitted = 0;

  const drain = (final: boolean): string[] => {
    const out: string[] = [];
    const emit = (end: number) => {
      const piece = tidy(buf.slice(0, end));
      buf = buf.slice(end);
      if (speakable(piece)) {
        out.push(piece);
        emitted++;
      }
    };
    for (;;) {
      buf = buf.replace(/^\s+/, "");
      if (!buf) break;
      let end = findBoundary(buf, 0, final);
      if (end < 0) {
        if (buf.length > maxChars) {
          emit(cutPoint(buf, maxChars));
          continue;
        }
        if (final) emit(buf.length);
        break;
      }
      // Merge very short fragments ("Achha.") with what follows.
      let waiting = false;
      const need = emitted === 0 && out.length === 0 ? Math.min(minChars, opts.firstMinChars ?? minChars) : minChars;
      while (tidy(buf.slice(0, end)).length < need) {
        const next = findBoundary(buf, end, final);
        if (next < 0) {
          waiting = !final;
          if (final) end = buf.length;
          break;
        }
        if (next > maxChars) break;
        end = next;
      }
      if (waiting) {
        if (buf.length > maxChars) emit(end);
        break;
      }
      if (end > maxChars) end = cutPoint(buf, maxChars);
      emit(end);
    }
    return out;
  };

  return {
    push(text: string): string[] {
      buf += text;
      return drain(false);
    },
    flush(): string[] {
      return drain(true);
    },
  };
}

/** Where to cut an over-long run: last comma/semicolon/colon/dash after 40% of max, else last space. */
function cutPoint(s: string, max: number): number {
  const head = s.slice(0, max);
  for (let i = head.length - 1; i > max * 0.4; i--) if (/[,;:—–]/.test(head[i]!)) return i + 1;
  const sp = head.lastIndexOf(" ");
  return sp > max * 0.3 ? sp + 1 : max;
}

function partialSuffix(s: string, tag: string): number {
  for (let n = Math.min(tag.length - 1, s.length); n > 0; n--) if (tag.startsWith(s.slice(-n))) return n;
  return 0;
}

/**
 * Parse a streaming voice-mode reply. push() returns the new complete sentences of the spoken
 * part (sanitized for TTS); once NOTES_MARKER appears nothing more is spoken. end() flushes the
 * last spoken sentence. result() gives the spoken text and the notes.
 */
export function createVoiceReplyParser(opts: SplitterOptions = {}) {
  const splitter = createSentenceSplitter(opts);
  let raw = "";
  let consumed = 0;
  let inNotes = false;
  let ended = false;
  const spoken: string[] = [];
  const clean = (list: string[]) => {
    const out = list.map((s) => sanitizeSpoken(s, opts.language)).map(tidy).filter(speakable);
    spoken.push(...out);
    return out;
  };
  return {
    push(chunk: string): string[] {
      raw += chunk;
      if (inNotes || ended) return [];
      const i = raw.indexOf(NOTES_MARKER);
      if (i >= 0) {
        inNotes = true;
        const fresh = raw.slice(consumed, i);
        consumed = i;
        return clean([...splitter.push(fresh), ...splitter.flush()]);
      }
      const safeEnd = raw.length - partialSuffix(raw, NOTES_MARKER);
      const fresh = raw.slice(consumed, safeEnd);
      consumed = safeEnd;
      return clean(splitter.push(fresh));
    },
    end(): string[] {
      if (ended) return [];
      ended = true;
      if (inNotes) return [];
      const fresh = raw.slice(consumed);
      consumed = raw.length;
      return clean([...splitter.push(fresh), ...splitter.flush()]);
    },
    get inNotes() {
      return inNotes;
    },
    /** Sentences emitted so far, in order. */
    get sentences(): readonly string[] {
      return spoken;
    },
    result(): { spoken: string; notes: string } {
      return { spoken: spoken.join(" "), notes: splitNotes(raw).notes };
    },
  };
}

/**
 * Shared history -> chat messages for /api/chat: last `maxTurns` items, consecutive same-role
 * turns merged (an interrupted reply can leave two user turns in a row), long items trimmed.
 */
export function historyToMessages(history: HistoryItem[], maxTurns = 10, maxChars = 1500): ChatMessage[] {
  const out: ChatMessage[] = [];
  for (const h of history.slice(-maxTurns)) {
    let content = (h.content || h.speak || "").trim();
    if (!content) continue;
    if (content.length > maxChars) content = content.slice(0, maxChars) + " …";
    const last = out[out.length - 1];
    if (last && last.role === h.role) last.content += "\n" + content;
    else out.push({ role: h.role, content });
  }
  while (out.length && out[0]!.role !== "user") out.shift();
  return out;
}
