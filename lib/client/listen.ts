// Browser-only: hear the student. Uses MediaRecorder -> /api/stt (Sarvam) when the server has STT,
// otherwise the browser's SpeechRecognition / webkitSpeechRecognition. Supports push-to-talk
// (startListening(...).stop()) and auto-stops after a stretch of silence.
import type { LanguageCode, STTResponse } from "../types";
import { getConfig } from "./config";
import { framesToWav } from "./wav";

export interface ListenOptions {
  /** Stop after this much silence once speech has started (default 1500 ms). */
  silenceMs?: number;
  /** Give up if nothing is said within this time (default 8000 ms). */
  noSpeechMs?: number;
  /** Hard cap on recording length (default 25000 ms; Sarvam REST accepts clips under 30 s). */
  maxMs?: number;
  /** Microphone level 0..1 per animation frame (server path only) for a mic meter. */
  onLevel?: (level: number) => void;
  /** Interim transcript (browser recognition only). */
  onInterim?: (text: string) => void;
  /** "listening" when the mic is open, "processing" while transcribing. */
  onState?: (state: "listening" | "processing") => void;
  /** The language the server heard (server recognition only; lib/stt-language.ts). */
  onLanguage?: (language: LanguageCode, fallback?: boolean) => void;
  signal?: AbortSignal;
}

export interface ListenSession {
  /** Resolves with the transcript ("" if nothing was heard). Rejects with ListenError. */
  result: Promise<string>;
  /** Push-to-talk release: stop recording and transcribe what was said. */
  stop(): void;
  /** Abort without transcribing; `result` resolves with "". */
  cancel(): void;
}

export class ListenError extends Error {
  constructor(
    /** "unsupported" | "permission_denied" | "no_microphone" | "stt_failed" | "network" */
    public code: string,
    message?: string,
  ) {
    super(message ?? code);
  }
}

// Minimal Web Speech API typings (not in TypeScript's DOM lib).
interface SRAlternative {
  transcript: string;
}
interface SRResult {
  isFinal: boolean;
  0: SRAlternative;
}
interface SREvent {
  resultIndex: number;
  results: ArrayLike<SRResult>;
}
interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  maxAlternatives: number;
  onresult: ((e: SREvent) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
  onspeechstart?: (() => void) | null;
  start(): void;
  stop(): void;
  abort(): void;
}
type SRCtor = new () => SpeechRecognitionLike;

function recognitionCtor(): SRCtor | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as { SpeechRecognition?: SRCtor; webkitSpeechRecognition?: SRCtor };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

function canRecord(): boolean {
  return typeof window !== "undefined" && typeof MediaRecorder !== "undefined" && !!navigator.mediaDevices?.getUserMedia;
}

/** Whether any listening method exists in this browser (server STT still needs /api/config). */
export function canListen(): boolean {
  return canRecord() || !!recognitionCtor();
}

/** Start listening. Call `.stop()` for push-to-talk release; silence also stops it automatically. */
export function startListening(language: LanguageCode, opts: ListenOptions = {}): ListenSession {
  let impl: { stop(): void; cancel(): void } | null = null;
  let pending: "stop" | "cancel" | null = null;
  const result = (async () => {
    const cfg = await getConfig();
    const ctl = {
      register: (i: { stop(): void; cancel(): void }) => {
        impl = i;
        if (pending === "stop") i.stop();
        else if (pending === "cancel") i.cancel();
      },
    };
    if (cfg.serverSTT && canRecord()) return listenServer(language, opts, ctl.register);
    if (recognitionCtor()) return listenBrowser(language, opts, ctl.register);
    throw new ListenError("unsupported", "Speech input is not supported in this browser.");
  })();
  opts.signal?.addEventListener("abort", () => (impl ? impl.cancel() : (pending = "cancel")), { once: true });
  return {
    result,
    stop: () => (impl ? impl.stop() : (pending = pending ?? "stop")),
    cancel: () => (impl ? impl.cancel() : (pending = "cancel")),
  };
}

/** Listen until the student stops talking; resolves with the transcript. */
export function listen(language: LanguageCode, opts: ListenOptions = {}): Promise<string> {
  return startListening(language, opts).result;
}

function pickMime(): string | undefined {
  const candidates = ["audio/webm;codecs=opus", "audio/webm", "audio/ogg;codecs=opus", "audio/mp4"];
  return candidates.find((m) => MediaRecorder.isTypeSupported?.(m));
}

async function listenServer(
  language: LanguageCode,
  opts: ListenOptions,
  register: (i: { stop(): void; cancel(): void }) => void,
): Promise<string> {
  const silenceMs = opts.silenceMs ?? 1500;
  const noSpeechMs = opts.noSpeechMs ?? 8000;
  const maxMs = opts.maxMs ?? 25000;
  let stream: MediaStream;
  try {
    stream = await navigator.mediaDevices.getUserMedia({
      audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true, channelCount: 1 },
    });
  } catch (e) {
    const name = (e as DOMException)?.name;
    throw new ListenError(name === "NotAllowedError" || name === "SecurityError" ? "permission_denied" : "no_microphone");
  }
  const mime = pickMime();
  const rec = new MediaRecorder(stream, mime ? { mimeType: mime } : undefined);
  const chunks: Blob[] = [];
  rec.ondataavailable = (e) => e.data.size && chunks.push(e.data);

  // Silence detection via an AnalyserNode on the mic.
  const Ctx = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  const ctx = Ctx ? new Ctx() : null;
  const analyser = ctx?.createAnalyser();
  if (ctx && analyser) {
    analyser.fftSize = 1024;
    ctx.createMediaStreamSource(stream).connect(analyser);
  }
  const buf = analyser ? new Float32Array(analyser.fftSize) : null;

  let cancelled = false;
  let raf = 0;
  const started = performance.now();
  let heardSpeech = false;
  let lastLoud = started;
  let noiseFloor = 0.01;

  const cleanup = () => {
    cancelAnimationFrame(raf);
    stream.getTracks().forEach((t) => t.stop());
    void ctx?.close().catch(() => {});
    opts.onLevel?.(0);
  };
  const stopRec = () => {
    if (rec.state !== "inactive") rec.stop();
  };
  register({
    stop: stopRec,
    cancel: () => {
      cancelled = true;
      stopRec();
    },
  });

  const tick = () => {
    const now = performance.now();
    if (analyser && buf) {
      analyser.getFloatTimeDomainData(buf);
      let sum = 0;
      for (let i = 0; i < buf.length; i++) sum += buf[i]! * buf[i]!;
      const rms = Math.sqrt(sum / buf.length);
      if (!heardSpeech) noiseFloor = noiseFloor * 0.95 + Math.min(rms, 0.05) * 0.05;
      const threshold = Math.max(0.02, noiseFloor * 2.5);
      if (rms > threshold) {
        lastLoud = now;
        if (now - started > 150) heardSpeech = true;
      }
      opts.onLevel?.(Math.min(1, rms * 6));
      if (heardSpeech && now - lastLoud > silenceMs) return stopRec();
      if (!heardSpeech && now - started > noSpeechMs) {
        cancelled = true; // nothing said
        return stopRec();
      }
    }
    if (now - started > maxMs) return stopRec();
    raf = requestAnimationFrame(tick);
  };

  const recorded = new Promise<Blob>((resolve) => {
    rec.onstop = () => {
      cleanup();
      resolve(new Blob(chunks, { type: rec.mimeType || mime || "audio/webm" }));
    };
  });
  rec.start(250);
  opts.onState?.("listening");
  if (ctx?.state === "suspended") await ctx.resume().catch(() => {});
  raf = requestAnimationFrame(tick);

  const blob = await recorded;
  if (cancelled || blob.size < 1000) return "";
  opts.onState?.("processing");
  const ext = blob.type.includes("mp4") ? "m4a" : blob.type.includes("ogg") ? "ogg" : "webm";
  const form = new FormData();
  // WebM (Chrome) is not accepted by Gnani STT, so send 16 kHz mono WAV like voice mode does.
  const wav = ext === "webm" ? await webmToWav(blob) : null;
  if (wav) form.append("audio", wav, "speech.wav");
  else form.append("audio", blob, `speech.${ext}`);
  form.append("language", language);
  let res: Response;
  try {
    res = await fetch("/api/stt", { method: "POST", body: form });
  } catch {
    throw new ListenError("network");
  }
  if (!res.ok) throw new ListenError("stt_failed", `HTTP ${res.status}`);
  const json = (await res.json()) as STTResponse;
  if (json.language) opts.onLanguage?.(json.language as LanguageCode, json.fallback);
  return (json.text ?? "").trim();
}

async function webmToWav(blob: Blob): Promise<Blob | null> {
  try {
    const ctx = new OfflineAudioContext(1, 1, 16000);
    const buf = await ctx.decodeAudioData(await blob.arrayBuffer());
    return framesToWav([buf.getChannelData(0)], buf.sampleRate);
  } catch {
    return null; // let the server try the original
  }
}

function listenBrowser(
  language: LanguageCode,
  opts: ListenOptions,
  register: (i: { stop(): void; cancel(): void }) => void,
): Promise<string> {
  const Ctor = recognitionCtor()!;
  const rec = new Ctor();
  rec.lang = language;
  rec.interimResults = true;
  rec.continuous = true; // we handle silence ourselves so push-to-talk can hold longer
  rec.maxAlternatives = 1;
  const silenceMs = opts.silenceMs ?? 1500;
  const noSpeechMs = opts.noSpeechMs ?? 8000;
  const maxMs = opts.maxMs ?? 25000;

  return new Promise<string>((resolve, reject) => {
    let finalText = "";
    let interim = "";
    let cancelled = false;
    let settled = false;
    let silenceTimer: ReturnType<typeof setTimeout> | undefined;
    const noSpeechTimer = setTimeout(() => !finalText && !interim && rec.stop(), noSpeechMs);
    const maxTimer = setTimeout(() => rec.stop(), maxMs);
    const armSilence = () => {
      clearTimeout(silenceTimer);
      silenceTimer = setTimeout(() => rec.stop(), silenceMs);
    };
    const settle = (fn: () => void) => {
      if (settled) return;
      settled = true;
      clearTimeout(silenceTimer);
      clearTimeout(noSpeechTimer);
      clearTimeout(maxTimer);
      fn();
    };
    register({
      stop: () => rec.stop(),
      cancel: () => {
        cancelled = true;
        rec.abort();
      },
    });
    rec.onresult = (e) => {
      interim = "";
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const r = e.results[i]!;
        if (r.isFinal) finalText += (finalText ? " " : "") + r[0].transcript.trim();
        else interim += r[0].transcript;
      }
      opts.onInterim?.((finalText + " " + interim).trim());
      armSilence();
    };
    rec.onerror = (e) => {
      if (e.error === "no-speech" || e.error === "aborted") return; // onend follows
      settle(() =>
        reject(new ListenError(e.error === "not-allowed" || e.error === "service-not-allowed" ? "permission_denied" : e.error === "network" ? "network" : "stt_failed", e.error)),
      );
    };
    rec.onend = () => settle(() => resolve(cancelled ? "" : (finalText || interim).trim()));
    try {
      rec.start();
      opts.onState?.("listening");
    } catch (err) {
      settle(() => reject(new ListenError("stt_failed", String(err))));
    }
  });
}
