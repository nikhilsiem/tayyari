import { redirectForAuth } from "./auth-redirect";
import { dlog } from "./debug-log";
// Browser-only: the hands-free voice conversation engine (a "phone call" with Vigya).
//
//   mic (getUserMedia, AEC/NS/AGC) -> AudioWorklet frames (~20 ms) -> energy VAD (vad.ts)
//   -> utterance with 300 ms pre-roll -> 16 kHz WAV -> POST /api/stt
//   -> POST /api/chat {mode:"voice"} streamed -> sentence splitter (voice-text.ts), stops at NOTES_MARKER
//   -> per-sentence GET /api/tts/stream played by a pool of <audio> elements (next sentence prefetched
//      while the current one plays) -> AnalyserNode -> onVigyaLevel (lip-sync)
//
// Streaming STT (optional, NEXT_PUBLIC_STREAMING_STT=1 + the voice relay, see services/voice-relay): while the
// student speaks, 16 kHz PCM frames go over a WebSocket to Sarvam saaras:v3-realtime. Sarvam's server VAD ends
// the utterance, the final transcript arrives ~130 ms later, and endpointing.ts decides when the *turn* is over
// (a short grace for finished-sounding text, a long one after a comma, filler or conjunction). While that grace
// runs the reply is started speculatively and its audio is held, so waiting costs nothing. If the relay is
// unavailable or drops mid-turn, the REST path below is used automatically.
//
// Barge-in: while Vigya speaks the VAD runs with a stricter threshold; sustained speech stops
// playback, aborts in-flight chat/TTS, records the interrupted reply and captures the new utterance.
// Without server keys it falls back to SpeechRecognition + speechSynthesis + the in-browser LLM.
//
// Usage (call from a tap so audio can start):
//   const s = await startVoiceSession({ language, history, onState, onVigyaLevel, onUserLevel, onTurn });
//   s.setMuted(true); s.sendText("integrate x squared"); s.interrupt(); s.end();
import { detectLanguage } from "../language-detect";
import type { ChatRequest, HistoryItem, LanguageCode, ProviderConfig, VoiceSession, VoiceSessionOptions, VoiceState } from "../types";
import { voiceTurnContent } from "../prompts";
import { getConfig } from "./config";
import { askVigya, groundingFromHeaders } from "./ai";
import { chooseVoice } from "./speech";
import { FeatureExtractor, Vad, type FrameFeatures } from "./vad";
import { encodeWav, framesToWav } from "./wav";
import { createVoiceReplyParser, historyToMessages } from "./voice-text";
import { DEFAULT_ENDPOINT, hasSpeech, joinFinals, restHoldMs, TurnDetector } from "./endpointing";
import { floatToPcm16, PcmChunker, StreamResampler } from "./pcm-stream";
import { speculationEnabled, streamingEnabled, SttStream } from "./stt-stream";
import { AckPlayer } from "./voice-ack";
import { currentTeacher, isDefaultTeacher } from "./current-teacher";
import { maybeSimliSpeaker } from "./simli-speaker";
import { studentHeaders } from "./simli";
import { setVigyaAnalyser } from "./vigya-analyser";
import { tp } from "@/lib/ui/i18n-pilot";

/* ------------------------------------------------------------------------------------------ */
/* Latency instrumentation                                                                     */
/* ------------------------------------------------------------------------------------------ */

export interface VoiceLatency {
  /** When the turn's measurements were taken (Date.now()). */
  at: number;
  input: "speech" | "text";
  engine: "server" | "browser";
  /** performance.now() marks. speechEnd = last voiced frame; vadEnd = VAD declared end of turn. */
  marks: {
    speechEnd: number;
    vadEnd: number;
    transcript?: number;
    firstSentence?: number;
    firstAudio?: number;
    /** Streaming STT only: Sarvam's vad.speech_end, transcript.final and the end-of-turn decision. */
    serverEnd?: number;
    final?: number;
    commit?: number;
    /** The instant acknowledgement clip started sounding (voice-ack.ts). */
    ackAudio?: number;
  };
  /** "stream" = WebSocket STT with server VAD; "rest" = record, upload, transcribe. */
  sttMode?: "stream" | "rest";
  /** The reply was started before the end-of-turn decision (its audio was held until the commit). */
  speculative?: boolean
  /** Derived durations in ms. */
  vadHangoverMs?: number;
  sttMs?: number;
  llmFirstSentenceMs?: number;
  ttsFirstAudioMs?: number;
  /** Streaming: last voiced frame -> Sarvam's vad.speech_end, -> transcript.final, and last final -> commit. */
  serverVadMs?: number;
  finalMs?: number;
  graceMs?: number;
  /** vadEnd -> first audio playing. */
  totalMs?: number;
  /** last voiced frame -> first audio playing (what the student feels). */
  totalFromSpeechEndMs?: number;
  /** last voiced frame -> acknowledgement clip sounding, and -> the FIRST sound of either kind (perceived wait). */
  ackMs?: number;
  perceivedMs?: number;
}

let lastLatency: VoiceLatency | null = null;

/** Latency of the most recent turn that reached audio (for a debug overlay). */
export function getLastLatency(): VoiceLatency | null {
  return lastLatency;
}

function finalizeLatency(l: VoiceLatency): VoiceLatency {
  const m = l.marks;
  const d = (a?: number, b?: number) => (a !== undefined && b !== undefined ? Math.round(a - b) : undefined);
  l.vadHangoverMs = d(m.vadEnd, m.speechEnd);
  l.sttMs = d(m.transcript, m.vadEnd);
  // With a speculative reply the first sentence can exist before the commit: count the LLM from the commit
  // and the TTS from whichever came last, so the stages still add up to the total.
  const llmFrom = m.transcript;
  const sentenceAt = m.firstSentence !== undefined && m.commit !== undefined ? Math.max(m.firstSentence, m.commit) : m.firstSentence;
  l.llmFirstSentenceMs = sentenceAt !== undefined && llmFrom !== undefined ? Math.round(sentenceAt - llmFrom) : undefined;
  l.ttsFirstAudioMs = d(m.firstAudio, sentenceAt);
  l.serverVadMs = d(m.serverEnd, m.speechEnd);
  l.finalMs = d(m.final, m.speechEnd);
  if (m.commit !== undefined && m.final !== undefined) l.graceMs = Math.round(m.commit - m.final);
  l.totalMs = d(m.firstAudio, m.vadEnd);
  l.totalFromSpeechEndMs = d(m.firstAudio, m.speechEnd);
  l.ackMs = d(m.ackAudio, m.speechEnd);
  l.perceivedMs = l.ackMs !== undefined && l.totalFromSpeechEndMs !== undefined ? Math.min(l.ackMs, l.totalFromSpeechEndMs) : l.totalFromSpeechEndMs;
  return l;
}

/* ------------------------------------------------------------------------------------------ */
/* Errors and fallback lines                                                                   */
/* ------------------------------------------------------------------------------------------ */

export class VoiceSessionError extends Error {
  constructor(
    /** "mic_denied" | "no_microphone" | "unsupported" */
    public code: string,
    message?: string,
  ) {
    super(message ?? code);
  }
}

const SORRY: Record<LanguageCode, string> = {
  "en-IN": "Sorry, I had a little trouble there. Could you say that again?",
  "hi-IN": "माफ़ कीजिए, थोड़ी दिक्कत आ गई। क्या आप फिर से बोलेंगे?",
  "ta-IN": "மன்னிக்கவும், சிறிய சிக்கல். மீண்டும் சொல்லுங்கள்?",
  "te-IN": "క్షమించండి, చిన్న సమస్య వచ్చింది. మళ్ళీ చెప్పగలరా?",
  "mr-IN": "माफ करा, थोडी अडचण आली. पुन्हा सांगाल का?",
  "bn-IN": "দুঃখিত, একটু সমস্যা হয়েছে। আবার বলবে?",
  "kn-IN": "ಕ್ಷಮಿಸಿ, ಸ್ವಲ್ಪ ತೊಂದರೆ ಆಯಿತು. ಮತ್ತೊಮ್ಮೆ ಹೇಳುತ್ತೀರಾ?",
};

/** Spoken when the call connects, so the student hears that Vigya is there and knows to talk. {n} = ", Name" or "". */
const GREETING: Record<LanguageCode, string> = {
  "en-IN": "Hi{n}! I'm Vigya. Ask me any doubt, in any language you like.",
  "hi-IN": "नमस्ते{n}! मैं विज्ञा हूँ। कोई भी सवाल पूछिए, किसी भी भाषा में।",
  "ta-IN": "வணக்கம்{n}! நான் விக்யா. உங்கள் சந்தேகத்தை எந்த மொழியிலும் கேளுங்கள்.",
  "te-IN": "నమస్కారం{n}! నేను విజ్ఞ. మీ సందేహం ఏ భాషలోనైనా అడగండి.",
  "mr-IN": "नमस्कार{n}! मी विज्ञा. तुमची कोणतीही शंका कोणत्याही भाषेत विचारा.",
  "bn-IN": "নমস্কার{n}! আমি বিজ্ঞা। যেকোনো প্রশ্ন যেকোনো ভাষায় জিজ্ঞেস করো।",
  "kn-IN": "ನಮಸ್ಕಾರ{n}! ನಾನು ವಿಜ್ಞಾ. ನಿಮ್ಮ ಸಂದೇಹವನ್ನು ಯಾವುದೇ ಭಾಷೆಯಲ್ಲಿ ಕೇಳಿ.",
};

/** A created teacher's greeting ({t} = their name, said as written). */
const GREETING_TEACHER: Record<LanguageCode, string> = {
  "en-IN": "Hi{n}! I'm {t}. Ask me any doubt, in any language you like.",
  "hi-IN": "नमस्ते{n}! मैं {t} हूँ। कोई भी सवाल पूछिए, किसी भी भाषा में।",
  "ta-IN": "வணக்கம்{n}! நான் {t}. உங்கள் சந்தேகத்தை எந்த மொழியிலும் கேளுங்கள்.",
  "te-IN": "నమస్కారం{n}! నేను {t}. మీ సందేహం ఏ భాషలోనైనా అడగండి.",
  "mr-IN": "नमस्कार{n}! मी {t}. तुमची कोणतीही शंका कोणत्याही भाषेत विचारा.",
  "bn-IN": "নমস্কার{n}! আমি {t}। যেকোনো প্রশ্ন যেকোনো ভাষায় জিজ্ঞেস করো।",
  "kn-IN": "ನಮಸ್ಕಾರ{n}! ನಾನು {t}. ನಿಮ್ಮ ಸಂದೇಹವನ್ನು ಯಾವುದೇ ಭಾಷೆಯಲ್ಲಿ ಕೇಳಿ.",
};

const BUSY: Partial<Record<LanguageCode, string>> = {
  "en-IN": "I'm a bit busy right now. Please try again in a minute.",
  "hi-IN": "मैं अभी थोड़ी बिज़ी हूँ। कृपया एक मिनट बाद फिर कोशिश कीजिए।",
};

const OFFLINE: Partial<Record<LanguageCode, string>> = {
  "en-IN": "It looks like the internet is off. Please check your connection.",
  "hi-IN": "लगता है इंटरनेट बंद है। ज़रा कनेक्शन देख लीजिए।",
};

/* ------------------------------------------------------------------------------------------ */
/* Shared audio graph: one AudioContext, a pool of unlocked <audio> elements, one analyser     */
/* ------------------------------------------------------------------------------------------ */

interface PoolEl {
  el: HTMLAudioElement;
  node: MediaElementAudioSourceNode | null;
  busy: boolean;
}

interface SharedAudio {
  ctx: AudioContext | null;
  analyser: AnalyserNode | null;
  pool: PoolEl[];
}

let shared: SharedAudio | null = null;
let silentUrl: string | null = null;
const POOL_SIZE = 3;

function silentWavUrl(): string {
  if (!silentUrl) silentUrl = URL.createObjectURL(new Blob([encodeWav(new Float32Array(160), 16000)], { type: "audio/wav" }));
  return silentUrl;
}

/** Must run synchronously inside a user gesture (unlocks autoplay, resumes the context). */
function getSharedAudio(): SharedAudio {
  if (!shared) {
    const Ctx = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    let ctx: AudioContext | null = null;
    let analyser: AnalyserNode | null = null;
    try {
      ctx = Ctx ? new Ctx({ latencyHint: "interactive" }) : null;
      if (ctx) {
        analyser = ctx.createAnalyser();
        analyser.fftSize = 1024;
        analyser.smoothingTimeConstant = 0.2;
        analyser.connect(ctx.destination);
        setVigyaAnalyser(analyser); // the avatar reads mouth shape from its spectrum
      }
    } catch {
      ctx = null;
    }
    const pool: PoolEl[] = [];
    for (let i = 0; i < POOL_SIZE; i++) {
      const el = new Audio();
      el.preload = "auto";
      (el as HTMLAudioElement & { playsInline?: boolean }).playsInline = true;
      let node: MediaElementAudioSourceNode | null = null;
      if (ctx && analyser) {
        try {
          node = ctx.createMediaElementSource(el);
          node.connect(analyser);
        } catch {
          node = null;
        }
      }
      pool.push({ el, node, busy: false });
    }
    shared = { ctx, analyser, pool };
  }
  const s = shared;
  if (s.ctx && s.ctx.state !== "running") void s.ctx.resume().catch(() => {});
  // Unlock each element with a silent clip while we still have the gesture (iOS/Android autoplay).
  for (const p of s.pool) {
    if (p.busy) continue;
    p.el.src = silentWavUrl();
    void p.el.play().catch(() => {});
  }
  if (typeof speechSynthesis !== "undefined") speechSynthesis.getVoices();
  return s;
}

function releaseEl(p: PoolEl): void {
  const el = p.el;
  el.onplaying = el.onended = el.onerror = null;
  try {
    el.pause();
    el.removeAttribute("src");
    el.load(); // aborts any in-flight download
  } catch {
    /* ignore */
  }
  p.busy = false;
}

/* ------------------------------------------------------------------------------------------ */
/* Speakers: server sentence pipeline and browser speechSynthesis                              */
/* ------------------------------------------------------------------------------------------ */

interface Speaker {
  enqueue(text: string): void;
  /** No more sentences will come. */
  close(): void;
  /** Stop immediately; `done` resolves. */
  stop(): void;
  /**
   * While held, sentences are accepted and their audio is prefetched but nothing plays (a speculative
   * reply waiting for the end-of-turn decision). `hold(false)` releases playback.
   */
  hold(on: boolean): void;
  /** Resolves when everything enqueued has been spoken (after close) or on stop. */
  done: Promise<void>;
  /** Current mouth level 0..1. */
  level(): number;
}

interface SpeakerCallbacks {
  /** A sentence started playing (first = the reply's first audio). */
  onStart(text: string): void;
}

function pickVoice(language: LanguageCode): SpeechSynthesisVoice | null {
  if (typeof speechSynthesis === "undefined") return null;
  return chooseVoice(speechSynthesis.getVoices(), language);
}

/** Synthetic mouth envelope (~5 Hz syllables) for speechSynthesis, which exposes no audio. */
function syntheticLevel(t: number): number {
  const syl = Math.pow(Math.abs(Math.sin(t * Math.PI * 5)), 0.6);
  return 0.12 + syl * (0.45 + 0.25 * Math.abs(Math.sin(t * 1.7)));
}

/** speechSynthesis queue. Used when there is no server TTS, and for single failed sentences. */
class BrowserSpeaker implements Speaker {
  private pending = 0;
  private closed = false;
  private stopped = false;
  private speaking = false;
  private held = false;
  private heldTexts: string[] = [];
  private resolve!: () => void;
  done = new Promise<void>((r) => (this.resolve = r));

  constructor(
    private language: LanguageCode,
    private cb: SpeakerCallbacks,
  ) {}

  hold(on: boolean): void {
    this.held = on;
    if (on) return;
    for (const t of this.heldTexts.splice(0)) this.enqueue(t);
    this.check();
  }

  enqueue(text: string): void {
    if (this.stopped) return;
    if (this.held) {
      this.heldTexts.push(text);
      return;
    }
    if (typeof speechSynthesis === "undefined") return;
    const u = new SpeechSynthesisUtterance(text);
    u.lang = this.language;
    const v = pickVoice(this.language);
    if (v) u.voice = v;
    u.rate = 1.05;
    u.pitch = 1.1;
    this.pending++;
    u.onstart = () => {
      if (this.stopped) return;
      this.speaking = true;
      this.cb.onStart(text);
    };
    const end = () => {
      this.speaking = false;
      this.pending--;
      this.check();
    };
    u.onend = end;
    u.onerror = end;
    speechSynthesis.speak(u);
  }
  close(): void {
    this.closed = true;
    this.check();
  }
  stop(): void {
    if (this.stopped) return;
    this.stopped = true;
    this.speaking = false;
    if (typeof speechSynthesis !== "undefined") speechSynthesis.cancel();
    this.resolve();
  }
  private check() {
    if (this.closed && !this.held && this.pending <= 0 && !this.heldTexts.length) {
      this.stopped = true;
      this.resolve();
    }
  }
  level(): number {
    return this.speaking ? syntheticLevel(performance.now() / 1000) : 0;
  }
}

/** Speak one line with speechSynthesis; resolves when done (or immediately if unsupported). */
function speakBrowserLine(text: string, language: LanguageCode, onStart?: () => void): BrowserSpeaker {
  const s = new BrowserSpeaker(language, { onStart: () => onStart?.() });
  s.enqueue(text);
  s.close();
  return s;
}

interface QueueItem {
  text: string;
  p: PoolEl | null;
  playRequested: boolean;
  started: boolean;
  timer?: ReturnType<typeof setTimeout>;
}

/**
 * Sentence pipeline over GET /api/tts/stream. Up to POOL_SIZE sentences are loading at once, so
 * the next sentence's audio is already downloading while the current one plays.
 */
class ServerSpeaker implements Speaker {
  private items: QueueItem[] = [];
  private cur = 0;
  private closed = false;
  private stopped = false;
  private fallback: BrowserSpeaker | null = null;
  private held = false;
  private smoothed = 0;
  private buf: Float32Array<ArrayBuffer> | null = null;
  private resolve!: () => void;
  done = new Promise<void>((r) => (this.resolve = r));

  constructor(
    private audio: SharedAudio,
    private language: LanguageCode,
    private cb: SpeakerCallbacks,
  ) {}

  hold(on: boolean): void {
    this.held = on;
    if (!on) this.pump();
  }

  enqueue(text: string): void {
    if (this.stopped) return;
    this.items.push({ text, p: null, playRequested: false, started: false });
    this.pump();
  }
  close(): void {
    this.closed = true;
    this.pump();
  }
  stop(): void {
    if (this.stopped) return;
    this.stopped = true;
    for (const it of this.items) {
      clearTimeout(it.timer);
      if (it.p) releaseEl(it.p);
      it.p = null;
    }
    this.fallback?.stop();
    this.resolve();
  }

  private url(text: string): string {
    return `/api/tts/stream?lang=${encodeURIComponent(this.language)}&text=${encodeURIComponent(text)}`;
  }

  private pump(): void {
    if (this.stopped) return;
    // Load the current sentence; prefetch the next ones only once it is playing, so the first
    // sentence does not share bandwidth/upstream capacity with the prefetches.
    // Only ONE extra sentence ahead: the current one has finished downloading by the time it plays, so
    // at most one voice request is ever in flight. Gnani allows a single active request per account
    // (parallel prefetches got 429 and the later sentences were lost).
    const ahead = this.items[this.cur]?.started ? 2 : 1;
    for (let i = this.cur; i < this.items.length && i < this.cur + ahead; i++) {
      const it = this.items[i]!;
      if (it.p) continue;
      const p = this.audio.pool.find((x) => !x.busy);
      if (!p) break;
      p.busy = true;
      it.p = p;
      p.el.onplaying = p.el.onended = p.el.onerror = null;
      p.el.preload = "auto";
      p.el.src = this.url(it.text);
      p.el.load();
      // A load error before its turn is handled when it becomes current.
      p.el.onerror = () => {
        if (this.items[this.cur] === it && !this.held) this.fail(it);
        else (it as QueueItem & { failed?: boolean }).failed = true;
      };
    }
    const it = this.items[this.cur];
    if (!it) {
      if (this.closed && !this.fallback) this.finish();
      return;
    }
    if (this.fallback || it.playRequested || !it.p || this.held) return;
    if ((it as QueueItem & { failed?: boolean }).failed) return this.fail(it);
    it.playRequested = true;
    const el = it.p.el;
    el.onplaying = () => {
      clearTimeout(it.timer);
      if (!it.started) {
        it.started = true;
        this.cb.onStart(it.text);
        this.pump(); // start prefetching the next sentences
      }
    };
    el.onended = () => this.next(it);
    el.onerror = () => this.fail(it);
    // Stall guard: no audio within 8 s -> speak this sentence with the browser voice.
    it.timer = setTimeout(() => !it.started && this.fail(it), 8000);
    if (this.audio.ctx && this.audio.ctx.state !== "running") void this.audio.ctx.resume().catch(() => {});
    el.play().catch((e: DOMException) => {
      if (e?.name !== "AbortError") this.fail(it);
    });
  }

  private next(it: QueueItem): void {
    clearTimeout(it.timer);
    if (it.p) releaseEl(it.p);
    it.p = null;
    if (this.items[this.cur] === it) this.cur++;
    this.pump();
  }

  /** Server audio failed for this sentence: say it with speechSynthesis, then continue. */
  private fail(it: QueueItem): void {
    if (this.stopped || this.items[this.cur] !== it || this.fallback) return;
    clearTimeout(it.timer);
    if (it.p) releaseEl(it.p);
    it.p = null;
    console.debug("[voice] server TTS failed for a sentence; using browser voice");
    const fb = speakBrowserLine(it.text, this.language, () => {
      if (!it.started) {
        it.started = true;
        this.cb.onStart(it.text);
      }
    });
    this.fallback = fb;
    void fb.done.then(() => {
      if (this.fallback !== fb) return;
      this.fallback = null;
      this.cur++;
      this.pump();
    });
  }

  private finish(): void {
    if (this.stopped) return;
    this.stopped = true;
    this.resolve();
  }

  level(): number {
    if (this.fallback) return this.fallback.level();
    const a = this.audio.analyser;
    const it = this.items[this.cur];
    if (!a || !it?.started) {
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

/* ------------------------------------------------------------------------------------------ */
/* Microphone capture                                                                          */
/* ------------------------------------------------------------------------------------------ */

const WORKLET = `class VigyaCapture extends AudioWorkletProcessor {
  constructor(o) { super(); this.n = o.processorOptions.frame; this.buf = new Float32Array(this.n); this.i = 0; }
  process(inputs) {
    const ch = inputs[0] && inputs[0][0];
    if (ch) for (let k = 0; k < ch.length; k++) {
      this.buf[this.i++] = ch[k];
      if (this.i === this.n) { this.port.postMessage(this.buf, [this.buf.buffer]); this.buf = new Float32Array(this.n); this.i = 0; }
    }
    return true;
  }
}
registerProcessor("vigya-capture", VigyaCapture);`;

interface Mic {
  stream: MediaStream;
  sampleRate: number;
  frameSamples: number;
  close(): void;
}

async function openMic(ctx: AudioContext, onFrame: (f: Float32Array) => void): Promise<Mic> {
  let stream: MediaStream;
  try {
    stream = await navigator.mediaDevices.getUserMedia({
      audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true, channelCount: 1 },
    });
  } catch (e) {
    const name = (e as DOMException)?.name;
    throw new VoiceSessionError(name === "NotAllowedError" || name === "SecurityError" ? "mic_denied" : "no_microphone", (e as Error)?.message);
  }
  const source = ctx.createMediaStreamSource(stream);
  const sink = ctx.createGain();
  sink.gain.value = 0; // keeps the capture node pulled without playing the mic
  sink.connect(ctx.destination);
  const sr = ctx.sampleRate;
  let node: AudioNode;
  let frameSamples: number;
  if (ctx.audioWorklet && typeof AudioWorkletNode !== "undefined") {
    frameSamples = Math.max(128, Math.round((sr * 0.02) / 128) * 128);
    const url = URL.createObjectURL(new Blob([WORKLET], { type: "application/javascript" }));
    try {
      await ctx.audioWorklet.addModule(url);
    } finally {
      URL.revokeObjectURL(url);
    }
    const w = new AudioWorkletNode(ctx, "vigya-capture", { numberOfInputs: 1, numberOfOutputs: 1, channelCount: 1, processorOptions: { frame: frameSamples } });
    w.port.onmessage = (e: MessageEvent<Float32Array>) => onFrame(e.data);
    node = w;
  } else {
    frameSamples = sr > 32000 ? 1024 : 512;
    const sp = ctx.createScriptProcessor(frameSamples, 1, 1);
    sp.onaudioprocess = (e) => onFrame(new Float32Array(e.inputBuffer.getChannelData(0)));
    node = sp;
  }
  source.connect(node);
  node.connect(sink);
  return {
    stream,
    sampleRate: sr,
    frameSamples,
    close() {
      stream.getTracks().forEach((t) => t.stop());
      try {
        source.disconnect();
        node.disconnect();
        sink.disconnect();
        if (node instanceof AudioWorkletNode) node.port.onmessage = null;
        else (node as ScriptProcessorNode).onaudioprocess = null;
      } catch {
        /* already disconnected */
      }
    },
  };
}

/* ------------------------------------------------------------------------------------------ */
/* Browser SpeechRecognition (no server STT)                                                   */
/* ------------------------------------------------------------------------------------------ */

interface SRResultLike {
  isFinal: boolean;
  0: { transcript: string };
}
interface SRLike {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  onresult: ((e: { resultIndex: number; results: ArrayLike<SRResultLike> }) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
  start(): void;
  abort(): void;
}

function srCtor(): (new () => SRLike) | null {
  const w = window as unknown as { SpeechRecognition?: new () => SRLike; webkitSpeechRecognition?: new () => SRLike };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

/* ------------------------------------------------------------------------------------------ */
/* The session                                                                                 */
/* ------------------------------------------------------------------------------------------ */

interface Turn {
  id: number;
  ctl: AbortController;
  stage: "transcribing" | "thinking" | "speaking" | "done";
  speaker: Speaker | null;
  spoken: string[];
  frames?: Float32Array[];
  latency: VoiceLatency;
  /** Fallback/error line: never recorded as a reply. */
  system?: boolean;
  /** Where the server said the reply came from (cited note, syllabus, or sent to the teacher). */
  grounding?: HistoryItem["grounding"];
  /** Streaming STT: the reply runs (audio held) before the end-of-turn decision. Not yet in the history. */
  speculative?: boolean;
  userText?: string;
  pendingUser?: HistoryItem;
  /** Language the recogniser reported for this turn (detected_language_code), if any. */
  sttLang?: string;
  /** The speech was in a language the app does not speak, shown in English. */
  heardOther?: boolean;
  /** Language of this turn: the picker language unless the student used another one (see lib/language-detect.ts). */
  lang?: LanguageCode;
}

/** AbortSignal.any with a fallback for older Android WebViews. */
function anySignal(signals: AbortSignal[]): AbortSignal {
  if (typeof AbortSignal.any === "function") return AbortSignal.any(signals);
  const ctl = new AbortController();
  for (const s of signals) {
    if (s.aborted) ctl.abort();
    else s.addEventListener("abort", () => ctl.abort(), { once: true });
  }
  return ctl.signal;
}

function timeoutSignal(ms: number): AbortSignal {
  const ctl = new AbortController();
  setTimeout(() => ctl.abort(), ms);
  return ctl.signal;
}

let lastWarm = 0;
/** Ask the server to open warm connections to Sarvam (while the student is still talking). */
function warmServer(): void {
  const now = Date.now();
  if (now - lastWarm < 2500) return;
  lastWarm = now;
  void fetch("/api/warm", { method: "POST", keepalive: true }).catch(() => {});
}

let turnSeq = 0;
const newId = () => `v${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;
const PREROLL_MS = 300;
/** On barge-in, look back this far for quieter speech that preceded the (stricter) trigger. */
const BARGE_LOOKBACK_MS = 1500;
const TRAILING_KEEP_MS = 250;
const MIN_UTTERANCE_MS = 300;

class Session implements VoiceSession {
  private state: VoiceState = "connecting";
  private audio: SharedAudio;
  private ack: AckPlayer;
  private cfg: ProviderConfig | null = null;
  private mic: Mic | null = null;
  private extractor: FeatureExtractor | null = null;
  private vad: Vad | null = null;
  private frameMs = 20;
  private ring: Float32Array[] = [];
  private ringEnergy: number[] = [];
  private ringMax = 40;
  private utter: Float32Array[] | null = null;
  private carry: Float32Array[] | null = null;
  /**
   * REST path: the transcript of a pause-delimited utterance that does not yet sound finished. Vigya keeps listening
   * for a moment; if the student carries on, the next transcript is merged into it, otherwise it is committed as a turn.
   */
  private held: { text: string; sttLang?: string; heardOther?: boolean; marks: { speechEnd: number; vadEnd: number }; timer?: ReturnType<typeof setTimeout> } | null = null;
  private turn: Turn | null = null;
  private history: HistoryItem[];
  private muted = false;
  private hidden = false;
  private ended = false;
  private raf = 0;
  private userLevel = 0;
  private sr: SRLike | null = null;
  private srWanted = false;
  private srText = { final: "", interim: "" };
  private srTimer: ReturnType<typeof setTimeout> | undefined;
  private onVisibility = () => this.handleVisibility();
  // --- streaming STT (see the header comment) ---
  private stt: SttStream | null = null;
  private streamWanted = false;
  private streamRetry = 0;
  private streamRetryTimer: ReturnType<typeof setTimeout> | undefined;
  private td = new TurnDetector({ ...DEFAULT_ENDPOINT, speculate: speculationEnabled() });
  private tdTimer: ReturnType<typeof setTimeout> | undefined;
  private rs: StreamResampler | null = null;
  private chunker = new PcmChunker();
  private frameSeq = 0;
  private lastSentSeq = -1;
  /** Frames are being streamed to Sarvam. */
  private sending = false;
  /** This utterance runs on the streaming path (the socket was ready when the student started). */
  private streamTurn = false;
  /** The socket died mid-turn: when the client VAD ends, transcribe over REST instead. */
  private restAtEnd = false;
  private clientEndAt = 0;
  private srvStarted = false;
  private firstPartialLogged = false;
  private sendStartAt = 0;
  private turnFrames: Float32Array[] = [];
  private lastVoicedAt = 0;
  private lastFrameSentAt = 0;
  private serverEndAt = 0;
  private finalAt = 0;

  constructor(private opts: VoiceSessionOptions) {
    this.audio = getSharedAudio(); // synchronous: we are still inside the user's tap
    this.ack = new AckPlayer({ ctx: this.audio.ctx, analyser: this.audio.analyser, language: opts.language });
    this.history = [...opts.history];
  }

  /* ---------- lifecycle ---------- */

  async start(): Promise<void> {
    this.setState("connecting");
    this.cfg = await getConfig();
    if (this.cfg.serverSTT) this.ack.preload();
    const serverStt = this.cfg.serverSTT && !!navigator.mediaDevices?.getUserMedia && !!this.audio.ctx;
    if (serverStt) {
      this.mic = await openMic(this.audio.ctx!, (f) => this.onFrame(f));
      this.frameMs = (this.mic.frameSamples / this.mic.sampleRate) * 1000;
      this.extractor = new FeatureExtractor(this.mic.sampleRate);
      this.vad = new Vad({ frameMs: this.frameMs });
      this.ringMax = Math.ceil((PREROLL_MS + BARGE_LOOKBACK_MS + this.vad.cfg.bargeInMinSpeechMs + this.vad.cfg.startGapMs + 200) / this.frameMs);
      if (streamingEnabled()) {
        this.rs = new StreamResampler(this.mic.sampleRate);
        this.streamWanted = true;
        void this.connectStream(); // in the background: until it is ready every utterance uses REST
      }
    } else if (srCtor()) {
      this.srWanted = true;
    } else {
      throw new VoiceSessionError("unsupported", "This browser cannot record speech.");
    }
    if (this.ended) return this.release();
    document.addEventListener("visibilitychange", this.onVisibility);
    this.loop();
    this.toIdle();
    void this.greet();
  }

  /** Vigya says hello with her real voice. The student can talk over it (barge-in) like any reply. */
  private async greet(): Promise<void> {
    if (this.ended || this.turn || this.history.length > 0 || !this.cfg?.serverTTS) return;
    const now = performance.now();
    const turn = this.newTurn({ speechEnd: now, vadEnd: now, transcript: now }, "text");
    turn.system = true;
    turn.stage = "thinking";
    turn.lang = this.opts.language;
    const name = this.opts.name?.trim().split(/\s+/)[0];
    const speaker = this.makeSpeaker(turn);
    turn.speaker = speaker;
    const teacher = currentTeacher();
    const hello = isDefaultTeacher(teacher)
      ? GREETING[this.opts.language] ?? GREETING["en-IN"]
      : (GREETING_TEACHER[this.opts.language] ?? GREETING_TEACHER["en-IN"]).replace("{t}", teacher.name);
    speaker.enqueue(hello.replace("{n}", name ? `, ${name}` : ""));
    speaker.close();
    await speaker.done.catch(() => {});
    if (this.turn !== turn) return; // the student started talking: barge-in already took over
    this.finishTurn(turn, false, "");
  }

  end(): void {
    if (this.ended) return;
    this.ended = true;
    this.cancelTurn(true);
    this.release();
  }

  private release(): void {
    this.dropHold();
    cancelAnimationFrame(this.raf);
    clearTimeout(this.srTimer);
    clearTimeout(this.tdTimer);
    clearTimeout(this.streamRetryTimer);
    this.streamWanted = false;
    this.stt?.close();
    this.stt = null;
    document.removeEventListener("visibilitychange", this.onVisibility);
    this.mic?.close();
    this.mic = null;
    this.ack.stop();
    this.stopRecognition();
    this.utter = null;
    this.ring = [];
    this.ringEnergy = [];
    this.opts.onVigyaLevel(0);
    this.opts.onUserLevel?.(0);
    if (this.audio.ctx && this.audio.ctx.state === "running") void this.audio.ctx.suspend().catch(() => {});
  }

  private setState(s: VoiceState, detail?: string): void {
    if (this.ended && s !== "connecting") return;
    if (s === this.state && !detail) return;
    this.state = s;
    dlog(`state:${s}`, detail);
    this.opts.onState(s, detail);
  }

  /** Back to waiting for the student (or paused if muted / tab hidden). */
  private toIdle(): void {
    if (this.ended) return;
    this.ack.stop();
    this.vad?.reset();
    this.utter = null;
    if (this.muted || this.hidden) {
      this.stopRecognition();
      this.setState("paused", this.hidden ? "hidden" : "muted");
      return;
    }
    this.setState("listening");
    if (this.srWanted) this.startRecognition();
  }

  private loop = (): void => {
    if (this.ended) return;
    const t = this.turn;
    this.opts.onVigyaLevel(t?.speaker ? t.speaker.level() : this.ack.level());
    this.opts.onUserLevel?.(this.muted ? 0 : this.userLevel);
    // Streaming: the server says the student is speaking but frames stopped (muted, tab hidden, stalled
    // mic). Declare the utterance over so the turn does not hang.
    if (this.td.isSpeaking && !this.sending && performance.now() - this.lastFrameSentAt > 2500) {
      dlog("srv:stall", "no audio sent for 2.5 s while server VAD in speech");
      this.td.speechEnd(performance.now());
      this.tdSchedule();
    }
    this.raf = requestAnimationFrame(this.loop);
  };

  /* ---------- public controls ---------- */

  /** The student taps Send now while speaking: end the turn here instead of waiting for silence (REST path only). */
  sendNow(): void {
    if (this.ended || !this.utter || this.streamTurn || !this.vad) return;
    const voiced = this.vad.voicedMs;
    this.vad.reset();
    this.endUtterance(0, voiced);
  }

  interrupt(): void {
    if (this.ended) return;
    this.cancelTurn(true);
    this.resetStreamTurn();
    this.toIdle();
  }

  setMuted(muted: boolean): void {
    if (this.ended || muted === this.muted) return;
    this.muted = muted;
    this.mic?.stream.getAudioTracks().forEach((t) => (t.enabled = !muted));
    if (muted) {
      this.dropHold();
      this.utter = null;
      this.vad?.reset();
      this.userLevel = 0;
      this.endSend();
      // Let Vigya finish her sentence; only an idle/listening session shows "paused".
      if (this.state === "listening" || this.state === "hearing") this.toIdle();
      if (this.srWanted) this.stopRecognition();
    } else if (!this.turn) {
      this.toIdle();
    }
  }

  sendText(text: string): void {
    const clean = text.trim();
    if (this.ended || !clean) return;
    this.cancelTurn(true);
    this.resetStreamTurn();
    const now = performance.now();
    const turn = this.newTurn({ speechEnd: now, vadEnd: now, transcript: now }, "text");
    this.userTurn(clean);
    void this.reply(turn);
  }

  /* ---------- capture (server STT path) ---------- */

  private onFrame(frame: Float32Array): void {
    if (this.ended || !this.vad || !this.extractor || !this.mic) return;
    if (this.muted || this.hidden) return;
    const f: FrameFeatures = this.extractor.process(frame);
    this.userLevel = Math.min(1, f.rms * 8);
    this.frameSeq++;
    this.ring.push(frame);
    this.ringEnergy.push(f.energy);
    if (this.ring.length > this.ringMax) {
      this.ring.shift();
      this.ringEnergy.shift();
    }
    if (this.utter) {
      this.utter.push(frame);
      if (this.restAtEnd) this.turnFrames.push(frame);
      warmServer(); // throttled: keeps upstream sockets warm for the whole utterance
    }
    if (this.sending) {
      this.streamPush(frame);
      this.checkStopSending();
    }

    const speaking = this.state === "speaking";
    const ev = this.vad.process(f, speaking);
    if (this.vad.state !== "silence" && this.vad.silenceMs === 0) this.lastVoicedAt = performance.now();
    if (ev === "start") {
      const pre = Math.round(PREROLL_MS / this.frameMs);
      let first = Math.max(0, this.ring.length - this.vad.utteranceFrames);
      if (speaking) {
        // The stricter barge-in trigger can miss a quieter first word ("Didi, ..."): walk back over
        // frames that would have passed the normal threshold, tolerating short gaps.
        const thr = this.vad.startThreshold(false);
        const maxBack = Math.round(BARGE_LOOKBACK_MS / this.frameMs);
        const maxGap = Math.round(300 / this.frameMs);
        let gap = 0;
        for (let j = first - 1; j >= 0 && first - j <= maxBack; j--) {
          if (this.ringEnergy[j]! > thr) {
            first = j;
            gap = 0;
          } else if (++gap > maxGap) break;
        }
      }
      this.utter = this.ring.slice(Math.max(0, first - pre));
      this.clearHoldTimer(); // the student is talking again: whatever was held stays held, but the clock stops
      warmServer();
      if (this.turn?.speculative) {
        // The student kept talking after a pause: the speculative reply was premature. The transcript so
        // far stays in the turn detector and merges with what comes next.
        this.abortSpeculation("client_vad_start");
      } else if (this.turn) {
        // Barge-in: the student talks over Vigya (or keeps talking while we transcribe/think).
        console.debug("[voice] barge-in during", this.turn.stage);
        dlog("barge-in", `${this.turn.stage} floor=${this.vad.noiseFloor.toFixed(4)}`);
        this.cancelTurn(true);
        this.resetStreamTurn();
      }
      this.setState("hearing");
      if (this.stt?.isReady) {
        this.streamTurn = true;
        this.restAtEnd = false;
        this.beginSend(this.utter);
      } else if (this.streamWanted && !this.td.active) {
        dlog("stt:rest-utterance", this.stt ? "socket not ready" : "no socket");
      }
    } else if (ev === "end" && this.utter && this.streamTurn && !this.restAtEnd) {
      // Streaming: the server decides when the utterance ended. Keep sending (silence) until it says so.
      this.utter = null;
      this.clientEndAt = performance.now();
      dlog("client-vad:end", `voiced=${Math.round(this.vad.voicedMs)}ms srvStarted=${this.srvStarted}`);
      this.checkStopSending();
    } else if (ev === "end" && this.utter) {
      this.endUtterance(this.vad.silenceMs, this.vad.voicedMs);
    }
  }

  /** The utterance is over (the detector heard enough silence, or the student tapped Send now): transcribe it. */
  private endUtterance(silenceMs: number, voicedMs: number): void {
    if (!this.utter) return;
    const now = performance.now();
    const speechEnd = now - silenceMs;
    const dropFrames = Math.max(0, Math.floor((silenceMs - TRAILING_KEEP_MS) / this.frameMs));
    let frames = this.utter.slice(0, Math.max(0, this.utter.length - dropFrames));
    if (this.streamTurn) {
      // The socket died mid-turn: transcribe everything captured for this turn over REST.
      frames = this.turnFrames.slice(0, Math.max(0, this.turnFrames.length - dropFrames));
      this.endSend();
      this.resetStreamTurn();
    }
    this.utter = null;
    if (voicedMs < MIN_UTTERANCE_MS) {
      console.debug("[voice] discarded short utterance", Math.round(voicedMs), "ms");
      this.carry = null;
      this.toIdle();
      if (this.held) this.armHold(400); // a cough or click after a held fragment: carry on towards the commit
      return;
    }
    if (this.carry) {
      frames = [...this.carry, ...frames];
      this.carry = null;
    }
    const turn = this.newTurn({ speechEnd, vadEnd: now }, "speech");
    turn.frames = frames;
    // No acknowledgement yet: a pause is not the end of the turn. It is armed once the turn is committed.
    void this.transcribe(turn, frames);
  }


  /* ---------- streaming STT (WebSocket via the voice relay) ---------- */

  private async connectStream(): Promise<void> {
    if (this.ended || !this.streamWanted || this.stt) return;
    dlog("stt:connect");
    const t0 = performance.now();
    const stt: SttStream = new SttStream(this.opts.language, {
      onSpeechStart: () => this.onSrvSpeechStart(stt),
      onSpeechEnd: () => this.onSrvSpeechEnd(stt),
      onPartial: (t) => this.onSrvPartial(stt, t),
      onFinal: (t) => this.onSrvFinal(stt, t),
      onClose: (info) => this.onStreamClosed(stt, info),
    });
    this.stt = stt;
    if (await stt.connect()) {
      this.streamRetry = 0;
      dlog("stt:open", `${Math.round(performance.now() - t0)}ms`);
    }
  }

  private onStreamClosed(stt: SttStream, info: { code: number; reason: string; wasReady: boolean; permanent: boolean }): void {
    if (this.stt !== stt) return;
    this.stt = null;
    dlog("stt:closed", `code=${info.code} ${info.reason} ready=${info.wasReady} permanent=${info.permanent}`);
    console.debug("[voice] streaming STT closed", info.code, info.reason);
    if (info.permanent) this.streamWanted = false;
    if (this.td.active || this.sending || (this.utter && this.streamTurn)) this.streamFallback("socket_closed");
    if (!this.streamWanted || this.ended) return;
    // Sarvam/relay session limit (4002) is routine: reconnect at once. Anything else backs off.
    const delay = info.code === 4002 ? 150 : [1000, 3000, 10_000, 30_000][Math.min(this.streamRetry++, 3)]!;
    clearTimeout(this.streamRetryTimer);
    this.streamRetryTimer = setTimeout(() => void this.connectStream(), delay);
  }

  /** Start streaming this utterance: the pre-roll goes out first (as a burst), then every frame. */
  private beginSend(frames: Float32Array[]): void {
    this.sending = true;
    this.srvStarted = false;
    this.clientEndAt = 0;
    this.firstPartialLogged = false;
    this.sendStartAt = performance.now();
    const n = frames.length;
    dlog("stream:send", `preroll=${n} frames`);
    for (let i = 0; i < n; i++) {
      const seq = this.frameSeq - (n - 1 - i);
      if (seq > this.lastSentSeq) this.streamPush(frames[i]!, seq);
    }
  }

  private streamPush(frame: Float32Array, seq = this.frameSeq): void {
    if (!this.rs) return;
    this.turnFrames.push(frame);
    if (this.turnFrames.length > 3000) this.turnFrames.shift(); // ~60 s: more than any turn
    const pcm = floatToPcm16(this.rs.push(frame));
    for (const c of this.chunker.push(pcm)) if (!this.stt?.sendPcm(c)) break;
    this.lastSentSeq = seq;
    this.lastFrameSentAt = performance.now();
  }

  private endSend(): void {
    this.sending = false;
    this.clientEndAt = 0;
    this.rs?.reset();
    this.chunker.reset();
  }

  /**
   * After the client VAD ends the utterance, keep sending (silence) until Sarvam's VAD has ended it too,
   * or give up after 1.5 s (and, if the server never heard speech, transcribe over REST instead).
   */
  private checkStopSending(): void {
    if (!this.sending || !this.clientEndAt) return;
    if (this.srvStarted && !this.td.isSpeaking) {
      dlog("stream:stop", "server ended the utterance");
      this.endSend();
    } else if (performance.now() - this.clientEndAt > 1500) {
      dlog("stream:stop", this.srvStarted ? "timeout, server still in speech" : "server never heard speech");
      const heard = this.srvStarted;
      this.endSend();
      if (!heard && !this.td.active) this.streamFallback("no_server_speech");
    }
  }

  /** Forget the in-flight streaming turn (audio, transcripts, timers). */
  private resetStreamTurn(): void {
    this.endSend();
    this.td.reset();
    clearTimeout(this.tdTimer);
    this.turnFrames = [];
    this.streamTurn = false;
    this.restAtEnd = false;
  }

  private onSrvSpeechStart(stt: SttStream): void {
    if (this.stt !== stt || this.ended) return;
    if (this.turn && !this.turn.speculative) return; // a committed reply is running: stale event
    this.td.speechStart();
    this.srvStarted = true;
    dlog("srv:speech_start");
    if (this.turn?.speculative) this.abortSpeculation("server_speech_start");
    if (this.state === "transcribing" || this.state === "listening") this.setState("hearing");
    this.tdSchedule();
  }

  private onSrvPartial(stt: SttStream, text: string): void {
    if (this.stt !== stt || this.ended || (this.turn && !this.turn.speculative)) return;
    this.td.partialText(text);
    if (!this.firstPartialLogged && text) {
      this.firstPartialLogged = true;
      dlog("srv:first_partial", `${Math.round(performance.now() - this.sendStartAt)}ms after streaming began, len=${text.length}`);
    }
  }

  private onSrvSpeechEnd(stt: SttStream): void {
    if (this.stt !== stt || this.ended || (this.turn && !this.turn.speculative)) return;
    const now = performance.now();
    this.serverEndAt = now;
    this.td.speechEnd(now);
    dlog("srv:speech_end", `+${Math.round(now - this.lastVoicedAt)}ms after last voiced frame`);
    if (this.state === "hearing") this.setState("transcribing");
    this.checkStopSending();
    this.tdPoll();
  }

  private onSrvFinal(stt: SttStream, text: string): void {
    if (this.stt !== stt || this.ended || (this.turn && !this.turn.speculative)) return;
    const now = performance.now();
    this.finalAt = now;
    this.td.final(text, now);
    dlog("srv:final", `len=${text.length} +${Math.round(now - this.lastVoicedAt)}ms after last voiced frame`);
    this.tdPoll();
  }

  private tdSchedule(): void {
    clearTimeout(this.tdTimer);
    const d = this.td.nextDeadline();
    if (d !== null) this.tdTimer = setTimeout(() => this.tdPoll(), Math.max(0, d - performance.now()));
  }

  private tdPoll(): void {
    if (this.ended) return;
    const a = this.td.poll(performance.now());
    switch (a.action) {
      case "speculate":
        this.startSpeculation(a.text);
        break;
      case "commit":
        this.commitStream(a.text, a.reason, a.completeness, a.graceMs);
        break;
      case "final_timeout":
        dlog("srv:final_timeout", `partialLen=${a.text.length}`);
        if (hasSpeech(a.text)) this.commitStream(a.text, "final_timeout", "ambiguous", 0);
        else this.streamFallback("final_timeout");
        break;
      case "empty":
        dlog("srv:empty_final");
        this.abortSpeculation("empty");
        this.resetStreamTurn();
        if (!this.turn) this.toIdle();
        break;
      default:
        break;
    }
    this.tdSchedule();
  }

  /** The transcript does not look unfinished: start the reply now, hold its audio until the commit. */
  private startSpeculation(text: string): void {
    if (this.turn && !this.turn.speculative) return;
    this.abortSpeculation("new_text");
    const turn = this.newTurn({ speechEnd: this.lastVoicedAt || performance.now(), vadEnd: this.serverEndAt || performance.now() }, "speech");
    turn.speculative = true;
    turn.userText = text;
    turn.pendingUser = { id: newId(), role: "user", content: text, via: "voice", at: Date.now() };
    turn.latency.sttMode = "stream";
    turn.latency.speculative = true;
    dlog("spec:start", `len=${text.length}`);
    void this.reply(turn);
  }

  private abortSpeculation(why = "?"): void {
    const t = this.turn;
    if (!t?.speculative) return;
    dlog("spec:abort", why);
    this.cancelTurn(false);
  }

  /** A speculative reply that failed is dropped silently; the commit then starts a normal reply. */
  private dropSpeculation(turn: Turn, why: string): void {
    dlog("spec:drop", why);
    turn.speaker?.stop();
    turn.stage = "done";
    if (this.turn === turn) this.turn = null;
  }

  /** End of turn: the student is done. Adopt the speculative reply if its text matches, else start one. */
  private commitStream(text: string, reason: string, completeness: string, graceMs: number): void {
    const now = performance.now();
    let turn = this.turn?.speculative && this.turn.userText === text ? this.turn : null;
    if (!turn && this.turn?.speculative) this.abortSpeculation("text_changed");
    if (!turn && this.turn) return; // a committed reply is already running
    const user: HistoryItem = turn?.pendingUser ?? { id: newId(), role: "user", content: text, via: "voice", at: Date.now() };
    const speechEnd = this.lastVoicedAt || now;
    dlog("turn:commit", `${reason} ${completeness} grace=${graceMs}ms spec=${!!turn} len=${text.length} +${Math.round(now - speechEnd)}ms after last voiced frame`);
    console.debug(`[voice] commit (${reason}, ${completeness}) ${Math.round(now - speechEnd)} ms after speech end, speculative=${!!turn}:`, text);
    // Reset the capture side first: the next sound is a new utterance (or a barge-in).
    this.endSend();
    this.td.reset();
    clearTimeout(this.tdTimer);
    this.turnFrames = [];
    this.streamTurn = false;
    this.restAtEnd = false;
    this.utter = null;
    this.vad?.reset();
    this.history.push(user);
    this.opts.onTurn(user);
    const marks = { speechEnd, vadEnd: now, transcript: now, serverEnd: this.serverEndAt || undefined, final: this.finalAt || undefined, commit: now };
    if (turn) {
      turn.speculative = false;
      turn.pendingUser = undefined;
      Object.assign(turn.latency.marks, marks);
      this.setState("thinking");
      turn.speaker?.hold(false);
    } else {
      turn = this.newTurn(marks, "speech");
      turn.latency.sttMode = "stream";
      void this.reply(turn);
    }
    this.scheduleAck(turn);
  }

  /**
   * The student's turn is confirmed finished: arm the instant acknowledgement (voice-ack.ts). It plays after ~350 ms
   * unless the real reply has started by then, the turn was cancelled (barge-in) or the transcript came back empty.
   */
  private scheduleAck(turn: Turn): void {
    if (this.ended || this.muted || turn.system) return;
    this.ack.arm(
      turn.id,
      () => ({ replyStarted: turn.stage === "speaking" || turn.latency.marks.firstAudio !== undefined, turnStale: this.turn !== turn || this.ended }),
      {
        onStart: () => {
          turn.latency.marks.ackAudio = performance.now();
          this.setState("speaking", "ack"); // avatar speaks; the VAD switches to its strict barge-in threshold (echo guard)
        },
        onEnd: () => {
          // Real audio has not started: back to "thinking" so the avatar does not look like it is still talking.
          if (this.turn === turn && turn.stage !== "speaking" && !this.ended) this.setState("thinking");
        },
      },
    );
  }

  /**
   * The streaming path cannot finish this turn (socket died, no final, or the server never heard speech):
   * transcribe the audio captured for the turn over REST, exactly like the non-streaming path.
   */
  private streamFallback(reason: string): void {
    dlog("stt:fallback-rest", reason);
    console.debug("[voice] streaming STT fallback to REST:", reason);
    const clientSpeaking = this.utter !== null;
    this.abortSpeculation("fallback");
    this.endSend();
    this.td.reset();
    clearTimeout(this.tdTimer);
    if (clientSpeaking) {
      this.restAtEnd = true; // the student is still talking: the client VAD end will transcribe turnFrames
      return;
    }
    const frames = this.turnFrames;
    this.turnFrames = [];
    this.streamTurn = false;
    if (this.turn) return;
    if (frames.length * this.frameMs < MIN_UTTERANCE_MS + 200) return this.toIdle();
    const now = performance.now();
    const turn = this.newTurn({ speechEnd: this.lastVoicedAt || now, vadEnd: now }, "speech");
    turn.frames = frames;
    void this.transcribe(turn, frames);
  }

  private newTurn(marks: VoiceLatency["marks"], input: VoiceLatency["input"]): Turn {
    const turn: Turn = {
      id: ++turnSeq,
      ctl: new AbortController(),
      stage: "transcribing",
      speaker: null,
      spoken: [],
      latency: { at: Date.now(), input, engine: this.cfg?.serverTTS ? "server" : "browser", marks, sttMode: input === "speech" ? "rest" : undefined },
    };
    this.turn = turn;
    return turn;
  }

  private async transcribe(turn: Turn, frames: Float32Array[]): Promise<void> {
    this.setState("transcribing");
    if (typeof navigator !== "undefined" && navigator.onLine === false) return this.failTurn(turn, "offline");
    const form = new FormData();
    form.append("audio", framesToWav(frames, this.mic!.sampleRate), "speech.wav");
    form.append("language", this.opts.language);
    let text = "";
    try {
      const res = await fetch("/api/stt", { method: "POST", body: form, signal: anySignal([turn.ctl.signal, timeoutSignal(25_000)]) });
      if (!res.ok) throw new Error(`stt ${res.status}`);
      const j = (await res.json()) as { text?: string; language?: string; fallback?: boolean };
      text = j.text?.trim() ?? "";
      turn.sttLang = j.language;
      turn.heardOther = j.fallback === true;
    } catch (e) {
      dlog("error", (e as Error)?.name + ": " + (e as Error)?.message);
      if (turn.ctl.signal.aborted || this.turn !== turn) return;
      console.debug("[voice] STT failed", (e as Error).message);
      return this.failTurn(turn, "stt_failed");
    }
    if (this.turn !== turn) return;
    turn.latency.marks.transcript = performance.now();
    console.debug(`[voice] transcript in ${Math.round(turn.latency.marks.transcript - turn.latency.marks.vadEnd)} ms:`, text);
    if (!/[\p{L}\p{N}]/u.test(text)) {
      this.turn = null;
      this.toIdle();
      if (!this.held) this.setState("listening", "unclear"); // UI: "Didn't catch that, please say it again"
      if (this.held) this.armHold(0); // the later noise held nothing: commit what was held
      return;
    }
    turn.frames = undefined;
    const full = this.held ? joinFinals([this.held.text, text]) : text;
    const wait = restHoldMs(full, performance.now() - turn.latency.marks.vadEnd);
    if (wait > 60) {
      // Does not sound finished yet: keep listening for a moment instead of replying to half a sentence.
      dlog("turn:hold", `${wait}ms "${full.slice(-40)}"`);
      this.dropHold();
      this.held = { text: full, sttLang: turn.sttLang, heardOther: turn.heardOther, marks: { speechEnd: turn.latency.marks.speechEnd ?? 0, vadEnd: turn.latency.marks.vadEnd } };
      this.turn = null;
      this.toIdle();
      this.armHold(wait);
      return;
    }
    this.dropHold();
    this.userTurn(full, turn.heardOther);
    this.scheduleAck(turn);
    await this.reply(turn);
  }

  private clearHoldTimer(): void {
    if (this.held?.timer) clearTimeout(this.held.timer);
    if (this.held) this.held.timer = undefined;
  }
  private dropHold(): void {
    this.clearHoldTimer();
    this.held = null;
  }
  private armHold(ms: number): void {
    if (!this.held) return;
    this.clearHoldTimer();
    this.held.timer = setTimeout(() => this.commitHeld(), Math.max(0, ms));
  }
  /** The student stayed quiet long enough: the held text is the turn. */
  private commitHeld(): void {
    const h = this.held;
    if (!h || this.ended) return;
    if (this.turn || this.utter || this.state === "hearing") return this.armHold(400); // busy: look again shortly
    this.held = null;
    const turn = this.newTurn({ speechEnd: h.marks.speechEnd, vadEnd: h.marks.vadEnd, transcript: performance.now() }, "speech");
    turn.sttLang = h.sttLang;
    turn.heardOther = h.heardOther;
    dlog("turn:commit-held", `"${h.text.slice(-40)}"`);
    this.userTurn(h.text, h.heardOther);
    this.scheduleAck(turn);
    void this.reply(turn);
  }

  private userTurn(text: string, heardOther?: boolean): void {
    const item: HistoryItem = { id: newId(), role: "user", content: text, via: "voice", at: Date.now(), ...(heardOther ? { heardOther } : {}) };
    this.history.push(item);
    this.opts.onTurn(item);
  }

  /* ---------- reply: streamed LLM -> sentences -> TTS ---------- */

  private async reply(turn: Turn): Promise<void> {
    if (this.turn !== turn || this.ended) return;
    turn.stage = "thinking";
    if (!turn.speculative) this.setState("thinking");
    const said = turn.pendingUser ?? this.history[this.history.length - 1];
    turn.lang = said && said.role === "user" ? detectLanguage(said.content, this.opts.language, turn.sttLang) : this.opts.language;
    const turnLang = turn.lang;
    const parser = createVoiceReplyParser({ minChars: 110, firstMinChars: 8, maxChars: 260, language: turnLang });
    const speaker = this.makeSpeaker(turn);
    turn.speaker = speaker;
    if (turn.speculative) speaker.hold(true);
    const onSentence = (s: string) => {
      if (this.turn !== turn) return;
      if (turn.latency.marks.firstSentence === undefined) {
        turn.latency.marks.firstSentence = performance.now();
        console.debug(`[voice] first sentence after ${Math.round(turn.latency.marks.firstSentence - (turn.latency.marks.transcript ?? 0))} ms`);
      }
      speaker.enqueue(s);
    };
    const req: ChatRequest = {
      messages: historyToMessages(turn.pendingUser ? [...this.history, turn.pendingUser] : this.history, 10),
      language: turnLang,
      exam: this.opts.exam,
      level: this.opts.level,
      mode: "voice",
    };
    try {
      if (this.cfg?.serverLLM) await this.streamServer(req, turn, (d) => parser.push(d).forEach(onSentence));
      else {
        await askVigya(req, { signal: turn.ctl.signal, onToken: (d) => parser.push(d).forEach(onSentence) });
      }
      parser.end().forEach(onSentence);
    } catch (e) {
      dlog("error", (e as Error)?.name + ": " + (e as Error)?.message);
      if (turn.ctl.signal.aborted || this.turn !== turn) return;
      console.debug("[voice] LLM failed", (e as Error).message);
      if (turn.speculative) return this.dropSpeculation(turn, "llm_failed");
      speaker.stop();
      const msg = (e as Error).message;
      return this.failTurn(turn, msg === "chat_busy" ? "busy" : msg === "daily_limit" ? "daily_limit" : "llm_failed");
    }
    if (this.turn !== turn) return;
    if (!parser.sentences.length) {
      if (turn.speculative) return this.dropSpeculation(turn, "empty_reply");
      speaker.stop();
      return this.failTurn(turn, "empty_reply");
    }
    speaker.close();
    await speaker.done;
    if (this.turn !== turn) return;
    const { notes } = parser.result();
    this.finishTurn(turn, false, notes);
  }

  private async streamServer(req: ChatRequest, turn: Turn, onDelta: (d: string) => void): Promise<void> {
    const res = await fetch("/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json", ...studentHeaders() },
      body: JSON.stringify(req),
      signal: turn.ctl.signal,
    });
    if (await redirectForAuth(res)) throw new Error("login_required");
    if (res.status === 429) {
      const b = (await res.json().catch(() => ({}))) as { error?: string };
      throw new Error(b.error === "daily_limit" ? "daily_limit" : "chat_busy");
    }
    if (!res.ok || !res.body) throw new Error(`chat ${res.status}`);
    turn.grounding = groundingFromHeaders(res.headers);
    if (turn.grounding) this.opts.onGrounding?.(turn.grounding);
    const reader = res.body.getReader();
    const decoder = new TextDecoder();
    try {
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        const d = decoder.decode(value, { stream: true });
        if (d) onDelta(d);
      }
      const tail = decoder.decode();
      if (tail) onDelta(tail);
    } finally {
      reader.releaseLock();
    }
  }

  private makeSpeaker(turn: Turn): Speaker {
    const cb: SpeakerCallbacks = {
      onStart: (text) => {
        if (this.turn !== turn) return;
        this.ack.yieldToReply();
        turn.spoken.push(text);
        this.opts.onCaption?.(text);
        if (turn.stage !== "speaking") {
          turn.stage = "speaking";
          if (this.srWanted) this.stopRecognition(); // no voice barge-in on the browser path (echo)
          this.setState("speaking");
        }
        if (turn.latency.marks.firstAudio === undefined && !turn.system) {
          turn.latency.marks.firstAudio = performance.now();
          lastLatency = finalizeLatency(turn.latency);
          console.debug("[voice] latency", JSON.stringify(lastLatency));
          if (lastLatency.input === "speech" && lastLatency.totalFromSpeechEndMs !== undefined) this.opts.onLatency?.(lastLatency.totalFromSpeechEndMs);
        }
      },
    };
    const lang = turn.lang ?? this.opts.language;
    if (!this.cfg?.serverTTS) return new BrowserSpeaker(lang, cb);
    // Hosted avatar (Simli): the reply audio goes to Simli; the <audio> speaker is its fallback.
    const plain = () => new ServerSpeaker(this.audio, lang, cb);
    return maybeSimliSpeaker(this.audio.ctx, lang, cb, plain) ?? plain();
  }

  /** Stop the current turn. Records what Vigya already said if she was interrupted mid-reply. */
  private cancelTurn(interrupted: boolean): void {
    const t = this.turn;
    if (!t) return;
    this.turn = null;
    this.ack.stop();
    t.ctl.abort();
    t.speaker?.stop();
    if (t.stage === "transcribing" && t.frames) this.carry = t.frames; // student kept talking: merge
    if (interrupted && !t.system && t.spoken.length) this.emitReply(t, true, "");
    t.stage = "done";
    this.opts.onCaption?.("");
  }

  private finishTurn(turn: Turn, interrupted: boolean, notes: string): void {
    if (this.turn !== turn) return;
    this.turn = null;
    if (!turn.system) this.emitReply(turn, interrupted, notes);
    turn.stage = "done";
    this.opts.onCaption?.("");
    this.toIdle();
  }

  private emitReply(turn: Turn, interrupted: boolean, notes: string): void {
    const spoken = turn.spoken.join(" ") + (interrupted ? " …" : "");
    const item: HistoryItem = {
      id: newId(),
      role: "assistant",
      content: voiceTurnContent(spoken, notes),
      speak: spoken,
      via: "voice",
      at: Date.now(),
      ...(turn.grounding ? { grounding: turn.grounding } : {}),
    };
    this.history.push(item);
    this.opts.onTurn(item);
  }

  /** Error path: say a short line with the browser voice, then listen again. */
  private failTurn(turn: Turn, code: string): void {
    if (this.turn !== turn || this.ended) return;
    this.setState("error", code);
    turn.system = true;
    turn.stage = "thinking";
    const line =
      code === "offline"
        ? (OFFLINE[this.opts.language] ?? SORRY[this.opts.language])
        : code === "busy"
          ? (BUSY[this.opts.language] ?? BUSY["en-IN"]!)
          : code === "daily_limit"
            ? tp(this.opts.language, "dailyLimit")
            : SORRY[this.opts.language];
    const speaker = new BrowserSpeaker(this.opts.language, {
      onStart: () => {
        if (this.turn !== turn) return;
        turn.stage = "speaking";
        this.setState("speaking", "fallback");
      },
    });
    turn.speaker = speaker;
    speaker.enqueue(line);
    speaker.close();
    const timeout = new Promise<void>((r) => setTimeout(r, 6000)); // some devices never fire onend
    void Promise.race([speaker.done, timeout]).then(() => {
      if (this.turn !== turn) return;
      speaker.stop();
      this.finishTurn(turn, false, "");
    });
  }

  /* ---------- tab visibility ---------- */

  private handleVisibility(): void {
    if (this.ended) return;
    if (document.visibilityState === "hidden") {
      this.hidden = true;
      this.cancelTurn(true);
      this.resetStreamTurn();
      this.toIdle();
    } else {
      this.hidden = false;
      if (this.audio.ctx && this.audio.ctx.state !== "running") void this.audio.ctx.resume().catch(() => {});
      if (!this.turn) this.toIdle();
    }
  }

  /* ---------- browser SpeechRecognition path ---------- */

  private startRecognition(): void {
    if (this.sr || this.ended || this.muted || this.hidden) return;
    const Ctor = srCtor();
    if (!Ctor) return;
    const rec = new Ctor();
    rec.lang = this.opts.language;
    rec.continuous = true;
    rec.interimResults = true;
    this.srText = { final: "", interim: "" };
    rec.onresult = (e) => {
      let interim = "";
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const r = e.results[i]!;
        if (r.isFinal) this.srText.final += (this.srText.final ? " " : "") + r[0].transcript.trim();
        else interim += r[0].transcript;
      }
      this.srText.interim = interim;
      if (this.state === "listening") this.setState("hearing");
      clearTimeout(this.srTimer);
      // Commit after a short pause (final results come ~0.5 s after the student stops).
      this.srTimer = setTimeout(() => this.commitRecognition(), this.srText.interim ? 1200 : 500);
    };
    rec.onerror = (e) => {
      if (e.error === "not-allowed" || e.error === "service-not-allowed") {
        this.srWanted = false;
        this.setState("error", "mic_denied");
      }
    };
    rec.onend = () => {
      if (this.sr !== rec) return;
      this.sr = null;
      // Chrome ends continuous recognition every so often; keep it alive while listening.
      if (this.srWanted && !this.turn && (this.state === "listening" || this.state === "hearing")) setTimeout(() => this.startRecognition(), 150);
    };
    this.sr = rec;
    try {
      rec.start();
    } catch {
      this.sr = null;
    }
  }

  private stopRecognition(): void {
    clearTimeout(this.srTimer);
    const rec = this.sr;
    this.sr = null;
    if (rec) {
      rec.onresult = rec.onend = rec.onerror = null;
      try {
        rec.abort();
      } catch {
        /* ignore */
      }
    }
  }

  private commitRecognition(): void {
    const text = `${this.srText.final} ${this.srText.interim}`.trim();
    this.srText = { final: "", interim: "" };
    if (!text || this.turn || this.ended) return;
    this.stopRecognition();
    const now = performance.now();
    const turn = this.newTurn({ speechEnd: now - 500, vadEnd: now, transcript: now }, "speech");
    turn.latency.engine = "browser";
    this.userTurn(text);
    void this.reply(turn);
  }
}

/**
 * Start a hands-free voice conversation. Call it from a tap/click handler (it unlocks audio
 * synchronously before its first await). Rejects with VoiceSessionError("mic_denied" |
 * "no_microphone" | "unsupported") after emitting onState("error", code).
 */
export async function startVoiceSession(opts: VoiceSessionOptions): Promise<VoiceSession> {
  if (typeof window === "undefined") throw new VoiceSessionError("unsupported", "startVoiceSession runs in the browser only.");
  const s = new Session(opts);
  try {
    await s.start();
  } catch (e) {
    const code = e instanceof VoiceSessionError ? e.code : "unsupported";
    opts.onState("error", code);
    s.end();
    throw e instanceof VoiceSessionError ? e : new VoiceSessionError(code, (e as Error)?.message);
  }
  return s;
}
