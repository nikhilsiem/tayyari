// Browser-only: WebSocket client for streaming speech-to-text through the voice relay
// (services/voice-relay), which forwards to Sarvam saaras:v3-realtime.
//   POST /api/voice-token -> { token, url } -> wss://relay/stt?token=...&lang=hi-IN
//   send: binary PCM16 16 kHz mono frames; receive: Sarvam JSON events (vad.speech_start, transcript.partial, ...)
// The real Sarvam key never reaches the browser. Any failure is reported through onClose and the
// voice session falls back to REST /api/stt.
import type { LanguageCode } from "../types";

/** Build-time flag NEXT_PUBLIC_STREAMING_STT=1; `?stt=rest` / `?stt=stream` in the page URL overrides it (for A/B tests). */
export function streamingEnabled(): boolean {
  try {
    const q = typeof location !== "undefined" ? new URLSearchParams(location.search).get("stt") : null;
    if (q === "rest") return false;
    if (q === "stream") return true;
  } catch {
    /* ignore */
  }
  const v = process.env.NEXT_PUBLIC_STREAMING_STT;
  return v === "1" || v === "true";
}

/** Speculative replies (start the LLM + TTS while the end-of-turn grace runs). On unless NEXT_PUBLIC_VOICE_SPECULATE=0. */
export function speculationEnabled(): boolean {
  return process.env.NEXT_PUBLIC_VOICE_SPECULATE !== "0";
}

export interface SttHandlers {
  onSpeechStart(): void;
  onSpeechEnd(): void;
  onPartial(text: string): void;
  onFinal(text: string): void;
  onClose(info: { code: number; reason: string; wasReady: boolean; permanent: boolean }): void;
}

export interface SttOptions {
  fetchToken?: () => Promise<{ token: string; url: string }>;
  socketFactory?: (url: string) => WebSocket;
  connectTimeoutMs?: number;
  pingMs?: number;
}

async function defaultFetchToken(): Promise<{ token: string; url: string }> {
  const res = await fetch("/api/voice-token", { method: "POST", cache: "no-store" });
  if (!res.ok) throw Object.assign(new Error(`voice-token ${res.status}`), { permanent: res.status === 503 });
  return (await res.json()) as { token: string; url: string };
}

export class SttStream {
  private ws: WebSocket | null = null;
  private ready = false;
  private closed = false;
  private pingTimer: ReturnType<typeof setInterval> | undefined;
  private connectTimer: ReturnType<typeof setTimeout> | undefined;
  private notified = false;

  constructor(
    private language: LanguageCode,
    private h: SttHandlers,
    private opts: SttOptions = {},
  ) {}

  /** Session.begin received: audio may flow. */
  get isReady(): boolean {
    return this.ready && !this.closed && this.ws?.readyState === 1;
  }

  /** Resolves true once the relay and Sarvam are connected; false if that failed (onClose is called too). */
  async connect(): Promise<boolean> {
    let info: { token: string; url: string };
    try {
      info = await (this.opts.fetchToken ?? defaultFetchToken)();
    } catch (e) {
      this.fail(1006, (e as Error).message, (e as { permanent?: boolean }).permanent === true);
      return false;
    }
    if (this.closed) return false;
    const url = `${info.url.replace(/\/+$/, "")}/stt?token=${encodeURIComponent(info.token)}&lang=${encodeURIComponent(this.language)}`;
    return new Promise<boolean>((resolve) => {
      let settled = false;
      const settle = (ok: boolean) => {
        if (settled) return;
        settled = true;
        clearTimeout(this.connectTimer);
        resolve(ok);
      };
      let ws: WebSocket;
      try {
        ws = this.opts.socketFactory ? this.opts.socketFactory(url) : new WebSocket(url);
      } catch (e) {
        this.fail(1006, (e as Error).message, false);
        return settle(false);
      }
      this.ws = ws;
      ws.binaryType = "arraybuffer";
      this.connectTimer = setTimeout(() => {
        this.fail(1006, "connect_timeout", false);
        settle(false);
      }, this.opts.connectTimeoutMs ?? 6000);
      ws.onmessage = (e) => {
        if (typeof e.data !== "string") return;
        let m: { event?: string; text?: string };
        try {
          m = JSON.parse(e.data);
        } catch {
          return;
        }
        switch (m.event) {
          case "session.begin":
            this.ready = true;
            this.pingTimer = setInterval(() => this.sendJson({ event: "ping" }), this.opts.pingMs ?? 15_000);
            settle(true);
            break;
          case "vad.speech_start":
            this.h.onSpeechStart();
            break;
          case "vad.speech_end":
            this.h.onSpeechEnd();
            break;
          case "transcript.partial":
            this.h.onPartial(m.text ?? "");
            break;
          case "transcript.final":
            this.h.onFinal(m.text ?? "");
            break;
          default:
            break;
        }
      };
      ws.onclose = (e) => {
        this.fail(e.code, e.reason, false);
        settle(false);
      };
      ws.onerror = () => {
        // A close event follows; failing here covers sockets that error before opening.
        this.fail(1006, "socket_error", false);
        settle(false);
      };
    });
  }

  /** Send one PCM16 frame (16 kHz mono). Dropped if the socket is not ready. */
  sendPcm(samples: Int16Array): boolean {
    if (!this.isReady) return false;
    this.ws!.send(samples.buffer.slice(samples.byteOffset, samples.byteOffset + samples.byteLength));
    return true;
  }

  private sendJson(o: object): void {
    if (this.ws?.readyState === 1) this.ws.send(JSON.stringify(o));
  }

  close(): void {
    if (this.closed) return;
    this.closed = true;
    this.notified = true; // an intentional close is not a failure
    this.teardown();
    try {
      this.ws?.close(1000);
    } catch {
      /* ignore */
    }
  }

  private teardown(): void {
    clearInterval(this.pingTimer);
    clearTimeout(this.connectTimer);
    this.ready = false;
  }

  private fail(code: number, reason: string, permanent: boolean): void {
    if (this.notified) return;
    const wasReady = this.ready;
    this.notified = true;
    this.closed = true;
    this.teardown();
    try {
      this.ws?.close();
    } catch {
      /* ignore */
    }
    this.h.onClose({ code, reason: reason || "", wasReady, permanent });
  }
}
