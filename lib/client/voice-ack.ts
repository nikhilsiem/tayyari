// Browser-only: the instant acknowledgement ("hmm, achha, dekhte hain") that covers the thinking gap of a voice turn.
//
// When the student's turn is confirmed finished, a short pre-recorded clip (public/audio/ack/<lang>/<n>.mp3, generated
// once by scripts/voice-bench/make-ack.mjs) plays if the real reply has not started within ACK_DELAY_MS. Cost: zero
// API calls at run time. The real reply is never delayed by it: when the first real sentence starts the clip is faded out.
// Echo guard: the session reports state "speaking" while the clip plays, so the VAD uses its stricter barge-in
// threshold, exactly as for Vigya's own voice; a real barge-in stops the clip (Session.cancelTurn).
//
// Pure helpers (variant rotation, URL, flag) are unit-tested in voice-ack.test.ts.
import type { LanguageCode } from "../types";
import { isDefaultTeacher } from "./current-teacher";

export const ACK_VARIANTS = 3;
/** Play the clip only if the real reply has not started this long after the turn was confirmed finished. */
export const ACK_DELAY_MS = 350;
/** Fade applied when the real reply takes over while the clip is still playing. */
const YIELD_FADE_MS = 90;

/** NEXT_PUBLIC_VOICE_ACK: on unless "0" / "false" / "off" / "no". Inlined at build time. */
export function ackEnabled(raw: string | undefined = process.env.NEXT_PUBLIC_VOICE_ACK): boolean {
  // Vigya's clips are pre-recorded files; other teachers get the same short phrases synthesised in their own voice
  // (teacherAckText + /api/tts, cached on the server), so the voice never changes mid-turn.
  return !/^(0|false|off|no)$/i.test((raw ?? "").trim());
}

/** Short acknowledgements for created teachers, spoken in their own voice. Two per language. */
const TEACHER_ACKS: Record<string, [string, string]> = {
  en: ["Hmm, okay.", "Right, let's see."],
  hi: ["Hmm, achha.", "Achha, dekhte hain."],
  mr: ["हम्म, बरं.", "बरं, बघूया."],
  ta: ["ம்ம், சரி.", "சரி, பார்க்கலாம்."],
  te: ["హ్మ్, సరే.", "సరే, చూద్దాం."],
  bn: ["হুম, আচ্ছা।", "আচ্ছা, দেখা যাক।"],
  kn: ["ಹ್ಮ್, ಸರಿ.", "ಸರಿ, ನೋಡೋಣ."],
};
export const teacherAckText = (language: LanguageCode, n: number): string => {
  const pair = TEACHER_ACKS[ackLang(language)] ?? TEACHER_ACKS.en!;
  return pair[(n - 1) % 2]!;
};

/** "hi-IN" -> "hi". */
export const ackLang = (language: LanguageCode): string => language.slice(0, 2).toLowerCase();

/** Clip n (1-based) for a language. */
export const ackUrl = (language: LanguageCode, n: number): string => `/audio/ack/${ackLang(language)}/${n}.mp3`;

/**
 * Variant rotation: a shuffled bag, so every clip is used once before any repeats and the same clip never
 * plays twice in a row (also across bag refills). `rand` is injectable for tests.
 */
export function createAckRotation(variants = ACK_VARIANTS, rand: () => number = Math.random) {
  let bag: number[] = [];
  let last = 0;
  return {
    next(): number {
      if (!bag.length) {
        bag = Array.from({ length: variants }, (_, i) => i + 1);
        for (let i = bag.length - 1; i > 0; i--) {
          const j = Math.floor(rand() * (i + 1));
          [bag[i], bag[j]] = [bag[j]!, bag[i]!];
        }
        // never start a new bag with the clip that just played
        if (variants > 1 && bag[bag.length - 1] === last) [bag[0], bag[bag.length - 1]] = [bag[bag.length - 1]!, bag[0]!];
      }
      last = bag.pop()!;
      return last;
    },
  };
}

export interface AckState {
  enabled: boolean;
  /** The real reply's first audio is already playing (or about to). */
  replyStarted: boolean;
  /** The turn is no longer the live one (barge-in, interrupt, error, empty transcript). */
  turnStale: boolean;
  /** An acknowledgement for this turn already played. */
  alreadyPlayed: boolean;
}

/** Pure guard evaluated when the ACK_DELAY_MS timer fires. */
export function shouldPlayAck(s: AckState): boolean {
  return s.enabled && !s.replyStarted && !s.turnStale && !s.alreadyPlayed;
}

export interface AckHooks {
  /** The clip started sounding (set the avatar to speaking, stamp the latency mark). */
  onStart(): void;
  /** The clip ended or was stopped. `interrupted` = stopped by us (barge-in / real reply), not played to the end. */
  onEnd(interrupted: boolean): void;
}

export interface AckPlayerOptions {
  ctx: AudioContext | null;
  /** The shared analyser (already connected to the destination): feeds the lip-sync level. */
  analyser: AnalyserNode | null;
  language: LanguageCode;
}

export class AckPlayer {
  private rotation = createAckRotation();
  private buffers = new Map<number, Promise<AudioBuffer | null>>();
  private timer: ReturnType<typeof setTimeout> | undefined;
  private source: AudioBufferSourceNode | null = null;
  private gain: GainNode | null = null;
  private el: HTMLAudioElement | null = null;
  private armedFor = 0;
  private gen = 0;
  private playedFor = 0;
  private active = false;
  private smoothed = 0;
  private buf: Float32Array<ArrayBuffer> | null = null;

  constructor(private o: AckPlayerOptions) {}

  get playing(): boolean {
    return this.active;
  }

  /** Fetch and decode the clips now, so playing one later costs no network time. Safe to call repeatedly. */
  preload(): void {
    if (!ackEnabled() || !this.o.ctx) return;
    for (let n = 1; n <= ACK_VARIANTS; n++) void this.buffer(n);
  }

  private buffer(n: number): Promise<AudioBuffer | null> {
    let p = this.buffers.get(n);
    if (!p) {
      const ctx = this.o.ctx;
      const own = !isDefaultTeacher();
      p = ctx
        ? (own
            ? // Only two phrases: clip 3 reuses clip 1's request (the server caches them per voice too).
              n > 2
              ? this.buffer(n - 2).then(() => fetchOwnAck(this.o.language, n))
              : fetchOwnAck(this.o.language, n)
            : fetch(ackUrl(this.o.language, n)))
            .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(String(r.status)))))
            .then((b) => ctx.decodeAudioData(b))
            .catch(() => null)
        : Promise.resolve(null);
      this.buffers.set(n, p);
    }
    return p;
  }

  /**
   * The turn `turnId` is confirmed finished. After ACK_DELAY_MS, if `state()` still allows it, play one clip.
   * One clip per turn. Re-arming for the same turn is a no-op.
   */
  arm(turnId: number, state: () => Omit<AckState, "enabled" | "alreadyPlayed">, hooks: AckHooks, delayMs = ACK_DELAY_MS): void {
    if (!ackEnabled() || this.armedFor === turnId) return;
    this.armedFor = turnId;
    clearTimeout(this.timer);
    this.timer = setTimeout(() => {
      if (!shouldPlayAck({ enabled: ackEnabled(), alreadyPlayed: this.playedFor === turnId, ...state() })) return;
      this.playedFor = turnId;
      void this.play(hooks, state);
    }, delayMs);
  }

  private async play(hooks: AckHooks, state: () => Omit<AckState, "enabled" | "alreadyPlayed">): Promise<void> {
    const n = this.rotation.next();
    const ctx = this.o.ctx;
    const g = this.gen;
    const buf = ctx ? await this.buffer(n) : null;
    if (g !== this.gen) return; // stopped while the clip was decoding
    // The decode may have taken a moment: re-check before making any sound.
    const s = state();
    if (s.replyStarted || s.turnStale || this.active) return;
    this.stopped = false;
    const finish = (interrupted: boolean) => {
      if (!this.active) return;
      this.active = false;
      this.source = null;
      this.el = null;
      this.finishNow = null;
      hooks.onEnd(interrupted || this.stopped);
    };
    this.finishNow = finish;
    if (ctx && buf) {
      if (ctx.state !== "running") void ctx.resume().catch(() => {});
      const src = ctx.createBufferSource();
      const gain = ctx.createGain();
      src.buffer = buf;
      src.connect(gain);
      gain.connect(this.o.analyser ?? ctx.destination);
      src.onended = () => finish(false);
      this.source = src;
      this.gain = gain;
      this.active = true;
      src.start();
      hooks.onStart();
      return;
    }
    // No WebAudio (or decode failed): a plain element, no lip-sync level.
    try {
      const el = new Audio(ackUrl(this.o.language, n));
      this.el = el;
      el.onended = () => finish(false);
      el.onerror = () => finish(true);
      this.active = true;
      await el.play();
      hooks.onStart();
    } catch {
      finish(true);
    }
  }

  /** Set while a clip is active; ends it immediately (used for the <audio> fallback). */
  private finishNow: ((interrupted: boolean) => void) | null = null;
  /** stop()/yieldToReply() asked for the end: the WebAudio `ended` event then reports interrupted. */
  private stopped = false;

  /** Cancel a pending clip and stop one that is playing (barge-in, interrupt, end of session). */
  stop(): void {
    clearTimeout(this.timer);
    this.armedFor = 0;
    this.gen++;
    this.silence(0);
  }

  /** The real reply starts: fade the clip out quickly instead of talking over it. */
  yieldToReply(): void {
    clearTimeout(this.timer);
    this.gen++;
    this.silence(YIELD_FADE_MS);
  }

  private silence(fadeMs: number): void {
    if (!this.active) return;
    this.stopped = true;
    const src = this.source;
    const el = this.el;
    if (src) {
      try {
        if (fadeMs > 0 && this.gain && this.o.ctx) {
          const t = this.o.ctx.currentTime;
          this.gain.gain.setValueAtTime(this.gain.gain.value, t);
          this.gain.gain.linearRampToValueAtTime(0, t + fadeMs / 1000);
          src.stop(t + fadeMs / 1000 + 0.01);
        } else src.stop();
      } catch {
        /* already stopped */
      }
      return; // `ended` fires finish(), which reports interrupted because of `stopped`
    }
    if (el) {
      el.pause();
      this.finishNow?.(true);
    }
  }

  /** Mouth level 0..1 while a clip plays (same measure as the server speaker). */
  level(): number {
    const a = this.o.analyser;
    if (!this.active || !a) {
      this.smoothed *= 0.8;
      return this.smoothed;
    }
    if (!this.buf || this.buf.length !== a.fftSize) this.buf = new Float32Array(a.fftSize);
    a.getFloatTimeDomainData(this.buf);
    let sum = 0;
    for (let i = 0; i < this.buf.length; i++) sum += this.buf[i]! * this.buf[i]!;
    const rms = Math.sqrt(sum / this.buf.length);
    const target = Math.min(1, Math.max(0, (rms - 0.01) * 5));
    this.smoothed += (target - this.smoothed) * (target > this.smoothed ? 0.6 : 0.25);
    return this.smoothed;
  }
}

/** A created teacher's acknowledgement clip, synthesised in their voice (the teacher cookie selects it). */
function fetchOwnAck(language: LanguageCode, n: number): Promise<Response> {
  return fetch("/api/tts", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ text: teacherAckText(language, n), language }),
  });
}
