// A Speaker (same shape as voice-session.ts's ServerSpeaker) that sends Vigya's reply audio to Simli instead
// of playing it through <audio>, so Simli's lips and Simli's own audio stay in sync.
//
//   sentence text -> GET /api/tts/stream (mp3) -> decodeAudioData -> PCM16 16 kHz -> 3000-sample chunks
//   -> SimliLink.send(), paced to stay ~1.2 s ahead of real time (so barge-in has little to clear and the
//   remote buffer never holds a whole reply)
//
// Sentence pipelining is kept: the next sentence is fetched and decoded (one request at a time, Gnani
// allows one active request) while the current one is being sent. If the link is not ready in time, or a
// send fails, the rest of the reply is handed to `makeFallback()` (the normal <audio> speaker).
import { chunkForSimli, pcmDurationMs, pcmLevel, SIMLI_PCM_RATE, toMono, toSimliPcm } from "./simli-audio";
import { peekSimliLink, type SimliLink } from "./simli";

/** Structurally identical to the Speaker / SpeakerCallbacks interfaces in voice-session.ts. */
export interface SpeakerLike {
  enqueue(text: string): void;
  close(): void;
  stop(): void;
  hold(on: boolean): void;
  done: Promise<void>;
  level(): number;
}
export interface SpeakerCbLike {
  onStart(text: string): void;
}

export interface SimliSpeakerDeps {
  link: SimliLink;
  fetchAudio(text: string, signal: AbortSignal): Promise<ArrayBuffer>;
  decode(buf: ArrayBuffer): Promise<{ samples: Float32Array; rate: number }>;
  makeFallback(): SpeakerLike;
  now?: () => number;
  /** How far ahead of real time audio may be queued at Simli. */
  aheadMs?: number;
  /** How long to wait for a connecting link before using the <audio> fallback for this reply. */
  connectWaitMs?: number;
  /** Delay from "queued" to "visible/audible" used to line the mouth level up with the video. */
  lagMs?: number;
}

interface Item {
  text: string;
  pcm: Int16Array | null;
  ready: Promise<boolean>;
  playAt: number;
}

export class SimliSpeaker implements SpeakerLike {
  private items: Item[] = [];
  private cur = 0;
  private closed = false;
  private stopped = false;
  private held = false;
  private running = false;
  private anySent = false;
  /** End (clock ms) of all audio queued at Simli so far. */
  private sentEnd = 0;
  private fb: SpeakerLike | null = null;
  private fbQueue: string[] = [];
  private fbLive = false;
  private ctl = new AbortController();
  private prepChain: Promise<boolean> = Promise.resolve(false);
  private sleepers = new Set<{ t: ReturnType<typeof setTimeout>; res: () => void }>();
  private startTimers = new Set<ReturnType<typeof setTimeout>>();
  private waker: (() => void) | null = null;
  private smoothed = 0;
  private resolve!: () => void;
  done = new Promise<void>((r) => (this.resolve = r));
  private now: () => number;
  private aheadMs: number;
  private connectWaitMs: number;
  private lagMs: number;

  constructor(
    private deps: SimliSpeakerDeps,
    private cb: SpeakerCbLike,
  ) {
    this.now = deps.now ?? (() => performance.now());
    this.aheadMs = deps.aheadMs ?? 1200;
    this.connectWaitMs = deps.connectWaitMs ?? 2500;
    this.lagMs = deps.lagMs ?? 180;
  }

  /* ---------- Speaker API ---------- */

  hold(on: boolean): void {
    this.held = on;
    this.fb?.hold(on);
    if (!on) this.wake();
  }

  enqueue(text: string): void {
    if (this.stopped) return;
    if (this.fb) return this.forward(text);
    const it: Item = { text, pcm: null, playAt: 0, ready: Promise.resolve(false) };
    it.ready = this.prepChain = this.prepChain.then(() => this.prepare(it));
    this.items.push(it);
    this.deps.link.warm(); // makes sure the connection is (being) opened as soon as there is something to say
    this.wake();
    if (!this.running) {
      this.running = true;
      void this.run();
    }
  }

  close(): void {
    this.closed = true;
    this.fb?.close();
    this.wake();
  }

  stop(): void {
    if (this.stopped) return;
    this.stopped = true;
    this.ctl.abort();
    for (const t of this.startTimers) clearTimeout(t);
    this.startTimers.clear();
    // Barge-in: only touch Simli's buffer if this reply put audio there that has not finished playing.
    if (this.anySent && this.sentEnd > this.now()) this.deps.link.clear();
    this.fb?.stop();
    for (const s of this.sleepers) {
      clearTimeout(s.t);
      s.res();
    }
    this.sleepers.clear();
    this.wake();
    this.resolve();
  }

  level(): number {
    if (this.fb) return this.fb.level();
    const t = this.now() - this.lagMs;
    let target = 0;
    for (const it of this.items) {
      if (!it.pcm || !it.playAt || t < it.playAt) continue;
      const idx = Math.floor(((t - it.playAt) / 1000) * SIMLI_PCM_RATE);
      if (idx < 0 || idx >= it.pcm.length) continue;
      target = pcmLevel(it.pcm, idx - 320, idx + 320); // +-20 ms window
      break;
    }
    this.smoothed += (target - this.smoothed) * (target > this.smoothed ? 0.6 : 0.25);
    return this.smoothed;
  }

  /* ---------- internals ---------- */

  private async prepare(it: Item): Promise<boolean> {
    if (this.stopped || this.fb) return false;
    try {
      const buf = await this.deps.fetchAudio(it.text, this.ctl.signal);
      const { samples, rate } = await this.deps.decode(buf);
      const pcm = toSimliPcm(samples, rate);
      if (!pcm.length) return false;
      it.pcm = pcm;
      return true;
    } catch {
      return false;
    }
  }

  private wake(): void {
    const w = this.waker;
    this.waker = null;
    w?.();
  }
  private waitWake(): Promise<void> {
    return new Promise((res) => (this.waker = res));
  }
  private sleep(ms: number): Promise<void> {
    return new Promise((res) => {
      const s = { t: setTimeout(() => (this.sleepers.delete(s), res()), Math.max(0, ms)), res };
      this.sleepers.add(s);
    });
  }

  private async run(): Promise<void> {
    while (!this.stopped && !this.fb) {
      const it = this.items[this.cur];
      if (!it) {
        if (this.closed) break;
        await this.waitWake();
        continue;
      }
      if (this.held) {
        await this.waitWake();
        continue;
      }
      const ok = await it.ready;
      if (this.stopped) return;
      if (this.held) continue;
      if (!ok) return this.toFallback(this.cur);
      if (!this.deps.link.isReady()) {
        const up = await this.deps.link.waitReady(this.connectWaitMs);
        if (this.stopped) return;
        if (this.held) continue;
        if (!up) return this.toFallback(this.cur);
      }
      if (!(await this.sendItem(it))) return this.toFallback(this.cur);
      this.cur++;
    }
    if (this.stopped || this.fb) return;
    // Everything is queued at Simli: finished when it has (estimated) played out.
    await this.sleep(this.sentEnd - this.now() + 200);
    if (this.stopped || this.fb) return;
    this.stopped = true;
    this.resolve();
  }

  /** Send one sentence in paced chunks. False when the link refused audio (caller falls back). */
  private async sendItem(it: Item): Promise<boolean> {
    const chunks = chunkForSimli(it.pcm!);
    it.playAt = Math.max(this.now(), this.sentEnd);
    this.sentEnd = it.playAt;
    for (let i = 0; i < chunks.length; i++) {
      const wait = this.sentEnd - this.now() - this.aheadMs;
      if (wait > 0) {
        await this.sleep(wait);
        if (this.stopped || this.fb) return true;
      }
      if (!this.deps.link.send(chunks[i]!)) {
        // Part of this sentence is already queued. If it has started playing, do not repeat it.
        if (i > 0 && it.playAt <= this.now()) this.cur++;
        return false;
      }
      if (i === 0) {
        this.anySent = true;
        const t = setTimeout(() => (this.startTimers.delete(t), !this.stopped && this.cb.onStart(it.text)), Math.max(0, it.playAt - this.now()));
        this.startTimers.add(t);
      }
      this.sentEnd += pcmDurationMs(chunks[i]!.byteLength / 2);
    }
    return true;
  }

  /** Hand the rest of the reply to the <audio> speaker, once what Simli already has has played out. */
  private toFallback(from: number): void {
    if (this.stopped || this.fb) return;
    const fb = (this.fb = this.deps.makeFallback());
    fb.hold(this.held);
    this.fbQueue = this.items.slice(from).map((i) => i.text);
    const flush = () => {
      if (this.stopped) return;
      this.fbLive = true;
      for (const t of this.fbQueue.splice(0)) fb.enqueue(t);
      if (this.closed) fb.close();
    };
    const wait = this.sentEnd - this.now();
    if (wait > 50) void this.sleep(wait).then(flush);
    else flush();
    void fb.done.then(() => {
      if (!this.stopped) {
        this.stopped = true;
        this.resolve();
      }
    });
  }

  private forward(text: string): void {
    if (this.fbLive) this.fb!.enqueue(text);
    else this.fbQueue.push(text);
  }
}

/* ------------------------------------------------------------------------------------------ */
/* Browser defaults                                                                            */
/* ------------------------------------------------------------------------------------------ */

export function ttsFetcher(language: string): SimliSpeakerDeps["fetchAudio"] {
  return async (text, signal) => {
    const res = await fetch(`/api/tts/stream?lang=${encodeURIComponent(language)}&text=${encodeURIComponent(text)}`, { signal });
    if (!res.ok) throw new Error(`tts ${res.status}`);
    return res.arrayBuffer();
  };
}

export function audioContextDecoder(ctx: BaseAudioContext): SimliSpeakerDeps["decode"] {
  return async (buf) => {
    // Callback form: older Safari has no promise-returning decodeAudioData.
    const ab = await new Promise<AudioBuffer>((res, rej) => ctx.decodeAudioData(buf, res, rej));
    const channels: Float32Array[] = [];
    for (let c = 0; c < ab.numberOfChannels; c++) channels.push(ab.getChannelData(c));
    return { samples: toMono(channels), rate: ab.sampleRate };
  };
}

/**
 * Used by voice-session.ts: a SimliSpeaker when the hosted avatar is on and usable for this call,
 * otherwise null (the caller then builds its normal <audio> speaker). `makeFallback` builds that normal
 * speaker for the mid-reply fallback.
 */
export function maybeSimliSpeaker(
  ctx: BaseAudioContext | null,
  language: string,
  cb: SpeakerCbLike,
  makeFallback: () => SpeakerLike,
): SpeakerLike | null {
  const link = peekSimliLink();
  if (!link || !ctx || !link.canTry()) return null;
  return new SimliSpeaker({ link, fetchAudio: ttsFetcher(language), decode: audioContextDecoder(ctx), makeFallback }, cb);
}
