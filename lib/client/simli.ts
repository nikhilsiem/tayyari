// Browser side of the Simli hosted avatar: the connection lifecycle ("link"), and the one adapter that
// touches the simli-client SDK (createSdkClient). Everything else here is SDK-free and unit-tested with a
// fake client (simli.test.ts).
//
// Flow, as the SDK (simli-client 3.2.0) defines it:
//   1. server mints a short-lived session token (POST /api/simli/session -> sessionToken)
//   2. new SimliClient(token, <video>, <audio>, null /* livekit: no ICE */, LogLevel.ERROR); client.start()
//      resolves on the first video frame; video and the avatar's voice arrive on the two elements
//   3. client.sendAudioData(Uint8Array) takes PCM16 16 kHz mono, queued after earlier audio
//   4. client.ClearBuffer() drops queued audio (barge-in); client.stop() hangs up
// A client is good for ONE session: reconnecting means a new token and a new client.
//
// Minutes are money, so the link only connects while a call is active, hangs up after IDLE_MS without
// speech in either direction, reconnects on the student's next utterance (or the next reply), and reports
// connected seconds to /api/simli/usage so the per-student cap works.

import { encodeWav } from "./wav";

let silentUrl: string | null = null;

import { isDefaultTeacher } from "./current-teacher";

export type AvatarMode = "simli" | "canvas";

/** NEXT_PUBLIC_AVATAR=simli turns the hosted avatar on; anything else is the free canvas avatar. */
export function avatarMode(): AvatarMode {
  // The hosted face is Vigya's: created teachers always use the canvas avatar with their own photo.
  if (typeof window !== "undefined" && !isDefaultTeacher()) return "canvas";
  return process.env.NEXT_PUBLIC_AVATAR === "simli" ? "simli" : "canvas";
}

export type SimliStatus =
  | "off" //         no call, or the hosted avatar is not enabled
  | "idle" //        call active, not connected (pre-warm or reconnect pending)
  | "connecting"
  | "ready" //       video is live
  | "failed" //      could not connect or dropped with an error: canvas avatar for the rest of the call
  | "capped" //      monthly minutes used up
  | "unavailable"; // keys not configured on the server

export const SIMLI_RATE = 16000;
export const IDLE_MS = 20_000;
export const CONNECT_TIMEOUT_MS = 9_000;

/** The small part of SimliClient this app uses. The SDK's class satisfies it; tests use a fake. */
export interface SimliClientLike {
  on(event: "start" | "stop" | "speaking" | "silent" | "error" | "startup_error", cb: (detail: string) => void): void;
  start(): Promise<void>;
  stop(): Promise<void>;
  sendAudioData(pcm16: Uint8Array): void;
  ClearBuffer(): void;
}

export type ClientFactory = (token: string, video: HTMLVideoElement, audio: HTMLAudioElement) => Promise<SimliClientLike>;

export interface SessionGrant {
  sessionToken: string;
  maxSessionSec?: number;
  remainingMin: number;
}

export class SessionDenied extends Error {
  constructor(public code: "cap_reached" | "unavailable" | "error") {
    super(code);
  }
}

export interface SimliLinkDeps {
  fetchSession(): Promise<SessionGrant>;
  createClient: ClientFactory;
  /** Report connected seconds; resolves to the minutes left when the server says. */
  reportUsage(seconds: number): Promise<number | undefined>;
  now?: () => number;
  idleMs?: number;
  connectTimeoutMs?: number;
}

export interface SimliSnapshot {
  status: SimliStatus;
  /** Minutes left this month as last reported by the server (not counting the live session). */
  remainingMin: number | null;
  /** Epoch ms the current session went live (0 when not connected). */
  connectedAt: number;
}

/** ------------------------------------------------------------------------------------------ */
export class SimliLink {
  private status: SimliStatus = "off";
  private remainingMin: number | null = null;
  private connectedAt = 0;
  private callActive = false;
  private video: HTMLVideoElement | null = null;
  private audio: HTMLAudioElement | null = null;
  private client: SimliClientLike | null = null;
  private gen = 0;
  private idleTimer: ReturnType<typeof setTimeout> | undefined;
  private listeners = new Set<() => void>();
  private snap: SimliSnapshot = { status: "off", remainingMin: null, connectedAt: 0 };
  private now: () => number;
  private idleMs: number;
  private connectTimeoutMs: number;

  constructor(private deps: SimliLinkDeps) {
    this.now = deps.now ?? (() => Date.now());
    this.idleMs = deps.idleMs ?? IDLE_MS;
    this.connectTimeoutMs = deps.connectTimeoutMs ?? CONNECT_TIMEOUT_MS;
  }

  /* ---------- observation ---------- */

  getStatus(): SimliStatus {
    return this.status;
  }
  snapshot(): SimliSnapshot {
    return this.snap;
  }
  subscribe(cb: () => void): () => void {
    this.listeners.add(cb);
    return () => this.listeners.delete(cb);
  }
  private set(status: SimliStatus, remainingMin = this.remainingMin): void {
    if (status === this.status && remainingMin === this.remainingMin && this.snap.connectedAt === this.connectedAt) return;
    this.status = status;
    this.remainingMin = remainingMin;
    this.snap = { status, remainingMin, connectedAt: this.connectedAt };
    this.listeners.forEach((l) => l());
  }

  /** Minutes left including the live session's elapsed time. */
  remainingNowMin(): number | null {
    if (this.remainingMin === null) return null;
    const live = this.status === "ready" ? (this.now() - this.connectedAt) / 60000 : 0;
    return Math.max(0, this.remainingMin - live);
  }

  /** Replies may be sent through Simli (now or once the pending connection is up). */
  canTry(): boolean {
    return this.callActive && (this.status === "idle" || this.status === "connecting" || this.status === "ready");
  }
  /**
   * Call inside the student's tap: lets the avatar's <audio> element play later without a gesture
   * (iOS Safari). The SDK replaces this silent clip with the live stream.
   */
  unlockAudio(): void {
    const a = this.audio;
    if (!a) return;
    try {
      if (!silentUrl) silentUrl = URL.createObjectURL(new Blob([encodeWav(new Float32Array(160), 16000)], { type: "audio/wav" }));
      if (!a.srcObject) a.src = silentUrl;
      void a.play().catch(() => {});
    } catch {
      /* best effort */
    }
  }
  isReady(): boolean {
    return this.status === "ready" && !!this.client;
  }

  /* ---------- elements and call lifecycle ---------- */

  attach(video: HTMLVideoElement, audio: HTMLAudioElement): void {
    this.video = video;
    this.audio = audio;
    if (this.callActive && this.status === "idle") this.warm();
  }
  detach(): void {
    this.hangUp("end");
    this.video = this.audio = null;
  }

  /** A call began (inside the student's tap): pre-warm the connection. */
  startCall(): void {
    this.callActive = true;
    // "unavailable" (keys missing) is remembered for the page's lifetime: no point asking again.
    // A failed/capped state from an earlier call is retried once per call.
    if (this.status !== "unavailable") this.set("idle");
    this.warm();
  }
  endCall(): void {
    this.callActive = false;
    this.hangUp("end");
    if (this.status !== "unavailable" && this.status !== "capped") this.set("off");
  }

  /* ---------- connecting ---------- */

  /** Start connecting if that makes sense (call active, not already connecting/connected, not given up). */
  warm(): void {
    if (!this.callActive || !this.video || !this.audio) return;
    if (this.status === "connecting" || this.status === "ready") return this.touch();
    if (this.status !== "idle") return;
    void this.connect();
  }

  private async connect(): Promise<void> {
    const gen = ++this.gen;
    this.set("connecting");
    let client: SimliClientLike | null = null;
    try {
      const grant = await this.deps.fetchSession();
      if (gen !== this.gen) return;
      this.set("connecting", grant.remainingMin);
      client = await this.deps.createClient(grant.sessionToken, this.video!, this.audio!);
      if (gen !== this.gen) {
        void client.stop().catch(() => {});
        return;
      }
      this.client = client;
      const c = client;
      c.on("stop", () => this.onDrop(c, false));
      c.on("error", () => this.onDrop(c, true));
      await withTimeout(c.start(), this.connectTimeoutMs);
      if (gen !== this.gen) {
        void c.stop().catch(() => {});
        return;
      }
      this.connectedAt = this.now();
      this.set("ready");
      this.armIdle();
    } catch (e) {
      if (gen !== this.gen) return;
      if (client) void client.stop().catch(() => {});
      this.client = null;
      this.connectedAt = 0;
      if (e instanceof SessionDenied) this.set(e.code === "cap_reached" ? "capped" : e.code === "unavailable" ? "unavailable" : "failed", e.code === "cap_reached" ? 0 : this.remainingMin);
      else this.set("failed");
    }
  }

  /** Resolves true when the link is ready, false when it cannot be (failed/capped/...) or after `ms`. */
  waitReady(ms: number): Promise<boolean> {
    if (this.isReady()) return Promise.resolve(true);
    if (!this.canTry()) return Promise.resolve(false);
    return new Promise((resolve) => {
      let timer: ReturnType<typeof setTimeout> | undefined;
      const done = (v: boolean) => {
        clearTimeout(timer);
        off();
        resolve(v);
      };
      const off = this.subscribe(() => {
        if (this.isReady()) done(true);
        else if (!this.canTry()) done(false);
      });
      timer = setTimeout(() => done(false), ms);
    });
  }

  /* ---------- audio ---------- */

  /** Queue PCM16 16 kHz mono audio. Returns false when the connection cannot take it (caller falls back). */
  send(pcm: Uint8Array): boolean {
    if (!this.client || this.status !== "ready") return false;
    try {
      this.client.sendAudioData(pcm);
    } catch {
      this.onDrop(this.client, true);
      return false;
    }
    this.touch();
    return true;
  }
  /** Barge-in: drop whatever Simli has queued so the avatar stops talking. */
  clear(): void {
    if (!this.client || this.status !== "ready") return;
    try {
      this.client.ClearBuffer();
    } catch {
      /* connection already gone */
    }
  }

  /* ---------- activity and idle disconnect ---------- */

  /** Speech or audio in either direction: push the idle timeout back. */
  touch(): void {
    if (this.status === "ready") this.armIdle();
  }
  /** The student is speaking: keep (or re-open) the connection so it is up by the time Vigya answers. */
  noteUserSpeech(): void {
    if (this.status === "ready") this.armIdle();
    else if (this.status === "idle") this.warm();
  }
  private armIdle(): void {
    clearTimeout(this.idleTimer);
    this.idleTimer = setTimeout(() => this.hangUp("idle"), this.idleMs);
  }

  /* ---------- teardown ---------- */

  private onDrop(c: SimliClientLike, error: boolean): void {
    if (this.client !== c) return;
    this.finishSession();
    this.client = null;
    this.gen++;
    this.set(error ? "failed" : this.callActive ? "idle" : "off");
  }

  private hangUp(reason: "idle" | "end"): void {
    this.gen++; // cancels an in-flight connect
    clearTimeout(this.idleTimer);
    const c = this.client;
    this.client = null;
    if (c) {
      this.finishSession();
      void c.stop().catch(() => {});
    }
    if (reason === "idle" && this.callActive) this.set("idle");
    else if (this.status === "connecting" || this.status === "ready" || this.status === "idle") this.set(this.callActive ? "idle" : "off");
  }

  /** Report the connected time of the session that just ended. */
  private finishSession(): void {
    clearTimeout(this.idleTimer);
    if (!this.connectedAt) return;
    const seconds = Math.round((this.now() - this.connectedAt) / 1000);
    const was = this.remainingMin;
    this.connectedAt = 0;
    if (seconds <= 0) return;
    // Optimistic local update, then the server's number.
    if (was !== null) this.remainingMin = Math.max(0, was - seconds / 60);
    void this.deps
      .reportUsage(seconds)
      .then((m) => {
        if (typeof m === "number") this.set(this.status, m);
      })
      .catch(() => {});
  }
}

function withTimeout<T>(p: Promise<T>, ms: number): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const t = setTimeout(() => reject(new Error("simli_timeout")), ms);
    p.then(
      (v) => (clearTimeout(t), resolve(v)),
      (e) => (clearTimeout(t), reject(e)),
    );
  });
}

/* ------------------------------------------------------------------------------------------ */
/* Browser wiring: server calls, the SDK adapter, and the singleton                            */
/* ------------------------------------------------------------------------------------------ */

/** Anonymous per-browser id. The cap is counted per this id until real student accounts exist (see docs/AVATAR.md). */
export function studentHeaders(): Record<string, string> {
  try {
    let id = localStorage.getItem("tayyari.sid");
    if (!id) {
      id = (crypto.randomUUID?.() ?? `${Date.now().toString(36)}${Math.random().toString(36).slice(2)}`).slice(0, 36);
      localStorage.setItem("tayyari.sid", id);
    }
    return { "x-vigya-student": id };
  } catch {
    return {};
  }
}

export async function fetchSimliSession(fetchImpl: typeof fetch = fetch): Promise<SessionGrant> {
  let res: Response;
  try {
    res = await fetchImpl("/api/simli/session", { method: "POST", headers: studentHeaders(), cache: "no-store" });
  } catch {
    throw new SessionDenied("error");
  }
  if (res.status === 402) throw new SessionDenied("cap_reached");
  if (res.status === 503) throw new SessionDenied("unavailable");
  if (!res.ok) throw new SessionDenied("error");
  const j = (await res.json()) as Partial<SessionGrant>;
  if (!j.sessionToken) throw new SessionDenied("error");
  return { sessionToken: j.sessionToken, maxSessionSec: j.maxSessionSec, remainingMin: typeof j.remainingMin === "number" ? j.remainingMin : 0 };
}

export async function reportSimliUsage(seconds: number, fetchImpl: typeof fetch = fetch): Promise<number | undefined> {
  // keepalive lets the request finish while the page is closing (sendBeacon cannot carry the student header).
  const res = await fetchImpl("/api/simli/usage", {
    method: "POST",
    headers: { "Content-Type": "application/json", ...studentHeaders() },
    body: JSON.stringify({ seconds }),
    keepalive: true,
  });
  if (!res.ok) return undefined;
  const j = (await res.json()) as { remainingMin?: number };
  return typeof j.remainingMin === "number" ? j.remainingMin : undefined;
}

/**
 * THE adapter around the SDK. Isolated here because these are the points the package's README does not
 * pin down and that need a live key to confirm: whether the SDK retries are acceptable (start() retries
 * network failures up to 10 times; the link's own timeout cuts that to CONNECT_TIMEOUT_MS) and
 * LogLevel.ERROR (quietest useful level).
 */
export const createSdkClient: ClientFactory = async (token, video, audio) => {
  const { SimliClient, LogLevel } = await import("simli-client");
  return new SimliClient(token, video, audio, null, LogLevel.ERROR) as unknown as SimliClientLike;
};

let link: SimliLink | null = null;

/** The page-wide link, or null when the hosted avatar is not enabled (NEXT_PUBLIC_AVATAR != simli). */
export function peekSimliLink(): SimliLink | null {
  return link;
}
export function getSimliLink(): SimliLink | null {
  if (avatarMode() !== "simli" || typeof window === "undefined") return null;
  if (!link) {
    link = new SimliLink({ fetchSession: () => fetchSimliSession(), createClient: createSdkClient, reportUsage: (s) => reportSimliUsage(s) });
    // Closing the tab must stop the meter.
    window.addEventListener("pagehide", () => link?.endCall());
  }
  return link;
}
/** Install a link (the dev test page and tests use a mock-backed one). */
export function setSimliLink(l: SimliLink | null): void {
  link = l;
}
