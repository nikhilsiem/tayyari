// Browser-only: Vigya speaks. Uses /api/tts (Sarvam, MP3) when available, otherwise the browser's
// speechSynthesis with a female Indian voice. Emits a real-time mouth-openness level (0..1) for
// the lip-sync avatar:
//  - server audio: WebAudio AnalyserNode RMS, once per animation frame;
//  - speechSynthesis (no audio stream): synthesized from word-boundary events plus a syllable-rate
//    jitter envelope.
import type { LanguageCode } from "../types";
import { browserVoiceHints } from "../teachers";
import { currentTeacher } from "./current-teacher";
import { getConfig } from "./config";

export interface SpeakOptions {
  /** Mouth openness 0..1, called every animation frame while speaking, and with 0 at the end. */
  onLevel?: (level: number) => void;
  /** Receives the <audio> element when server TTS is used (e.g. for custom visualisers). */
  onAudioElement?: (el: HTMLAudioElement) => void;
  onStart?: (engine: "server" | "browser") => void;
  /** Speaking rate multiplier for the browser voice (default 1). */
  rate?: number;
  signal?: AbortSignal;
}

let current: { cancel: () => void } | null = null;
let audioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === "undefined") return null;
  if (!audioCtx) {
    const Ctx = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctx) return null;
    audioCtx = new Ctx();
  }
  return audioCtx;
}

/**
 * Call from a user gesture (tap/click) once, so later speech isn't blocked by autoplay rules
 * (iOS Safari in particular). Also primes speechSynthesis voices.
 */
export function unlockAudio(): void {
  const ctx = getAudioContext();
  if (ctx && ctx.state === "suspended") void ctx.resume().catch(() => {});
  if (typeof speechSynthesis !== "undefined") speechSynthesis.getVoices();
}

let generation = 0;

/** Stop any speech in progress (server audio or speechSynthesis). */
export function stop(): void {
  generation++;
  const c = current;
  current = null;
  c?.cancel();
  if (typeof speechSynthesis !== "undefined") speechSynthesis.cancel();
}

export function isSpeaking(): boolean {
  return current !== null;
}

/**
 * Speak `text` in `language`. Resolves when speech finishes or is stopped; any previous speech
 * is stopped first. Server audio problems fall back to the browser voice. Rejects only if no
 * speech engine exists at all.
 */
export async function speak(text: string, language: LanguageCode, opts: SpeakOptions = {}): Promise<void> {
  stop();
  const gen = ++generation;
  const clean = text.trim();
  if (!clean || opts.signal?.aborted) return;
  const isCancelled = () => gen !== generation;
  const setCurrent = (c: { cancel: () => void }) => {
    if (gen === generation) current = c;
    else c.cancel();
  };
  setCurrent({ cancel: () => {} });
  const onAbort = () => {
    if (gen === generation) stop();
  };
  opts.signal?.addEventListener("abort", onAbort, { once: true });
  try {
    const cfg = await getConfig();
    if (cfg.serverTTS && !isCancelled()) {
      const ok = await speakServer(clean, language, opts, isCancelled, setCurrent);
      if (ok || isCancelled()) return;
    }
    if (!isCancelled()) await speakBrowser(clean, language, opts, isCancelled, setCurrent);
  } finally {
    opts.signal?.removeEventListener("abort", onAbort);
    opts.onLevel?.(0);
    if (gen === generation) current = null;
  }
}

// ---------- server TTS + AnalyserNode ----------

async function speakServer(
  text: string,
  language: LanguageCode,
  opts: SpeakOptions,
  isCancelled: () => boolean,
  setCurrent: (c: { cancel: () => void }) => void,
): Promise<boolean> {
  const ctl = new AbortController();
  setCurrent({ cancel: () => ctl.abort() });
  let blob: Blob;
  try {
    const res = await fetch("/api/tts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text, language }),
      signal: ctl.signal,
    });
    if (!res.ok) return false;
    blob = await res.blob();
  } catch {
    return false;
  }
  if (isCancelled() || ctl.signal.aborted) return true;

  const url = URL.createObjectURL(blob);
  const audio = new Audio();
  audio.src = url;
  audio.preload = "auto";
  opts.onAudioElement?.(audio);

  const ctx = getAudioContext();
  let analyser: AnalyserNode | null = null;
  let source: MediaElementAudioSourceNode | null = null;
  if (ctx) {
    try {
      if (ctx.state === "suspended") await ctx.resume().catch(() => {});
      source = ctx.createMediaElementSource(audio);
      analyser = ctx.createAnalyser();
      analyser.fftSize = 1024;
      analyser.smoothingTimeConstant = 0.3;
      source.connect(analyser);
      analyser.connect(ctx.destination);
    } catch {
      analyser = null;
    }
  }

  return new Promise<boolean>((resolve) => {
    let raf = 0;
    let smoothed = 0;
    const buf = analyser ? new Float32Array(analyser.fftSize) : null;
    let done = false;
    const finish = (ok: boolean) => {
      if (done) return;
      done = true;
      cancelAnimationFrame(raf);
      audio.pause();
      try {
        source?.disconnect();
        analyser?.disconnect();
      } catch {
        /* already disconnected */
      }
      URL.revokeObjectURL(url);
      opts.onLevel?.(0);
      resolve(ok);
    };
    setCurrent({ cancel: () => finish(true) });
    const tick = () => {
      if (analyser && buf) {
        analyser.getFloatTimeDomainData(buf);
        let sum = 0;
        for (let i = 0; i < buf.length; i++) sum += buf[i]! * buf[i]!;
        const rms = Math.sqrt(sum / buf.length);
        // Speech RMS is typically 0.02..0.3; map to 0..1 with a soft gate for silence.
        const target = Math.min(1, Math.max(0, (rms - 0.01) * 5));
        smoothed += (target - smoothed) * (target > smoothed ? 0.6 : 0.25);
        opts.onLevel?.(smoothed);
      }
      raf = requestAnimationFrame(tick);
    };
    audio.onended = () => finish(true);
    audio.onerror = () => finish(false);
    audio.onplaying = () => {
      opts.onStart?.("server");
      if (!raf) raf = requestAnimationFrame(tick);
      if (!analyser) startSyntheticLevels(opts, () => done); // e.g. no WebAudio: still animate
    };
    audio.play().catch(() => finish(false)); // autoplay blocked -> browser voice fallback
  });
}

// ---------- speechSynthesis + synthetic levels ----------

const FEMALE_HINTS = ["female", "woman", "heera", "kalpana", "swara", "lekha", "veena", "priya", "aditi", "raveena", "kajal", "sangeeta", "neerja", "pallavi", "shruti", "vani", "google"];
const MALE_HINTS = ["male", "hemant", "rishi", "prabhat", "madhur", "ravi", "kumar", "valluvar", "mohan", "manoj", "arjun"];

function loadVoices(): Promise<SpeechSynthesisVoice[]> {
  if (typeof speechSynthesis === "undefined") return Promise.resolve([]);
  const v = speechSynthesis.getVoices();
  if (v.length) return Promise.resolve(v);
  return new Promise((resolve) => {
    const t = setTimeout(() => resolve(speechSynthesis.getVoices()), 1200);
    speechSynthesis.addEventListener(
      "voiceschanged",
      () => {
        clearTimeout(t);
        resolve(speechSynthesis.getVoices());
      },
      { once: true },
    );
  });
}

/** Score voices: language match first, then female/persona hints; avoid known male voices. */
export function chooseVoice(voices: SpeechSynthesisVoice[], language: LanguageCode, hints = browserVoiceHints(currentTeacher().gender)): SpeechSynthesisVoice | null {
  const lang = language.toLowerCase();
  const base = lang.split("-")[0]!;
  let best: SpeechSynthesisVoice | null = null;
  let bestScore = -Infinity;
  for (const v of voices) {
    const vl = v.lang.toLowerCase().replace("_", "-");
    const name = v.name.toLowerCase();
    let s = 0;
    if (vl === lang) s += 20;
    else if (vl.startsWith(base + "-") || vl === base) s += 12;
    else if (vl.endsWith("-in")) s += 2;
    else s -= 20;
    for (const h of hints) if (h.toLowerCase() !== lang && name.includes(h.toLowerCase())) s += 4;
    if (FEMALE_HINTS.some((h) => name.includes(h))) s += 3;
    if (MALE_HINTS.some((h) => new RegExp(`\\b${h}\\b`).test(name))) s -= 8;
    if (v.localService) s += 1;
    if (s > bestScore) {
      bestScore = s;
      best = v;
    }
  }
  return bestScore > -10 ? best : null;
}

/** Split into sentence-sized utterances (Chrome cuts off long utterances after ~15 s). */
function sentences(text: string): string[] {
  const parts = text.replace(/\s+/g, " ").match(/[^.!?।॥]+[.!?।॥]*/g) ?? [text];
  const out: string[] = [];
  for (const p of parts) {
    const t = p.trim();
    if (!t) continue;
    if (out.length && (out[out.length - 1]!.length + t.length < 180)) out[out.length - 1] += " " + t;
    else out.push(t);
  }
  return out;
}

/** Synthetic mouth signal: ~5 Hz syllable envelope with jitter, plus a pulse on each word boundary. */
function startSyntheticLevels(opts: SpeakOptions, isDone: () => boolean): { pulse(): void; pause(p: boolean): void } {
  let pulse = 0;
  let paused = false;
  let level = 0;
  let phase = Math.random() * Math.PI * 2;
  let freq = 5;
  let last = performance.now();
  const tick = (now: number) => {
    if (isDone()) return;
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    if (Math.random() < dt * 2) freq = 4 + Math.random() * 3; // vary syllable rate
    phase += dt * freq * Math.PI * 2;
    const syllable = Math.pow(Math.max(0, Math.sin(phase)), 0.6) * (0.55 + Math.random() * 0.35);
    pulse *= Math.exp(-dt * 8);
    const target = paused ? 0 : Math.min(1, 0.08 + syllable * 0.7 + pulse * 0.4);
    level += (target - level) * Math.min(1, dt * 18);
    opts.onLevel?.(level);
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
  return {
    pulse: () => {
      pulse = 1;
      phase = Math.PI / 2; // open the mouth at the start of a word
    },
    pause: (p) => (paused = p),
  };
}

async function speakBrowser(
  text: string,
  language: LanguageCode,
  opts: SpeakOptions,
  isCancelled: () => boolean,
  setCurrent: (c: { cancel: () => void }) => void,
): Promise<void> {
  if (typeof speechSynthesis === "undefined") throw new Error("speech_unavailable");
  const voice = chooseVoice(await loadVoices(), language);
  if (isCancelled()) return;
  const parts = sentences(text);
  let done = false;
  await new Promise<void>((resolve) => {
    const finish = () => {
      if (done) return;
      done = true;
      clearInterval(keepAlive);
      resolve();
    };
    setCurrent({
      cancel: () => {
        speechSynthesis.cancel();
        finish();
      },
    });
    const levels = startSyntheticLevels(opts, () => done);
    levels.pause(true);
    // Chrome desktop pauses long queues silently; nudging resume() keeps it going.
    const keepAlive = setInterval(() => {
      if (speechSynthesis.speaking && !speechSynthesis.paused) speechSynthesis.resume();
    }, 10_000);
    let started = false;
    parts.forEach((p, i) => {
      const u = new SpeechSynthesisUtterance(p);
      u.lang = language;
      if (voice) u.voice = voice;
      u.rate = opts.rate ?? 0.95;
      u.pitch = 1.1; // slightly higher reads as a younger female voice on generic engines
      u.onstart = () => {
        levels.pause(false);
        levels.pulse();
        if (!started) {
          started = true;
          opts.onStart?.("browser");
        }
      };
      u.onboundary = (e) => {
        if (e.name === "word" || e.name === undefined) levels.pulse();
      };
      u.onend = () => {
        if (i === parts.length - 1) finish();
        else levels.pause(true);
      };
      u.onerror = () => {
        if (i === parts.length - 1) finish();
      };
      speechSynthesis.speak(u);
    });
    if (!parts.length) finish();
  });
}
