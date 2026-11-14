"use client";
// Runs the real pipeline (SimliLink + SimliSpeaker: decode -> 16 kHz PCM -> chunks -> send, barge-in, idle
// disconnect, cap, fallback) against a mock Simli client that draws a face from the audio it receives.
// "Live" mode uses the real SDK and /api/simli/session (needs SIMLI_API_KEY + SIMLI_FACE_ID).
import { useEffect, useRef, useState } from "react";
import { createSdkClient, fetchSimliSession, reportSimliUsage, SessionDenied, SimliLink, type SimliClientLike } from "@/lib/client/simli";
import { audioContextDecoder, SimliSpeaker, ttsFetcher, type SpeakerLike } from "@/lib/client/simli-speaker";
import { encodeWav } from "@/lib/client/wav";
import { useSimliSnapshotOf } from "./use-snapshot";

type Mode = "mock" | "live";
type Fault = "none" | "cap" | "nokey" | "fail" | "slow";

/** Synthetic "speech": a voiced tone with a syllable envelope, as WAV bytes at 24 kHz. */
function speechWav(seconds: number): ArrayBuffer {
  const rate = 24000;
  const n = Math.round(rate * seconds);
  const x = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const t = i / rate;
    const env = Math.max(0, Math.sin(t * Math.PI * 4.2)) ** 0.7;
    x[i] = 0.5 * env * (Math.sin(2 * Math.PI * 190 * t) + 0.4 * Math.sin(2 * Math.PI * 570 * t));
  }
  return encodeWav(x, rate);
}

class MockClient implements SimliClientLike {
  private h: Record<string, Array<(d: string) => void>> = {};
  private raf = 0;
  level = 0;
  private playQueueEnd = 0;
  constructor(
    private video: HTMLVideoElement,
    private stats: { chunks: number; bytes: number; clears: number },
    private fault: Fault,
    private canvas: HTMLCanvasElement,
  ) {}
  on(ev: string, cb: (d: string) => void) {
    (this.h[ev] ??= []).push(cb);
  }
  async start() {
    await new Promise((r) => setTimeout(r, this.fault === "slow" ? 12000 : 500));
    if (this.fault === "fail") throw "ERROR: INVALID_FACE_ID";
    const c = this.canvas;
    const g = c.getContext("2d")!;
    this.video.srcObject = c.captureStream(15);
    void this.video.play().catch(() => {});
    const draw = () => {
      const now = performance.now();
      const speaking = now < this.playQueueEnd;
      const open = speaking ? 0.2 + 0.8 * Math.abs(Math.sin(now / 90)) : 0.05;
      g.fillStyle = "#1a1512";
      g.fillRect(0, 0, c.width, c.height);
      g.fillStyle = "#d9b08c";
      g.beginPath();
      g.ellipse(c.width / 2, c.height / 2, 70, 90, 0, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = "#401010";
      g.beginPath();
      g.ellipse(c.width / 2, c.height / 2 + 40, 24, 4 + 16 * open, 0, 0, Math.PI * 2);
      g.fill();
      this.raf = requestAnimationFrame(draw);
    };
    draw();
  }
  async stop() {
    cancelAnimationFrame(this.raf);
    this.video.srcObject = null;
  }
  sendAudioData(d: Uint8Array) {
    this.stats.chunks++;
    this.stats.bytes += d.byteLength;
    const now = performance.now();
    this.playQueueEnd = Math.max(now, this.playQueueEnd) + (d.byteLength / 2 / 16000) * 1000;
  }
  ClearBuffer() {
    this.stats.clears++;
    this.playQueueEnd = 0;
  }
}

export default function AvatarTest() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const audioRef = useRef<HTMLAudioElement>(null);
  const faceRef = useRef<HTMLCanvasElement>(null);
  const ctxRef = useRef<AudioContext | null>(null);
  const linkRef = useRef<SimliLink | null>(null);
  const speakerRef = useRef<SimliSpeaker | null>(null);
  const stats = useRef({ chunks: 0, bytes: 0, clears: 0, fallbacks: 0, usage: [] as number[], starts: [] as string[] });
  const [mode, setMode] = useState<Mode>("mock");
  const [fault, setFault] = useState<Fault>("none");
  const [text, setText] = useState("Newton's second law says force equals mass times acceleration. Try it with a two kilogram block.");
  const [log, setLog] = useState<string[]>([]);
  const [, bump] = useState(0);
  const say = (s: string) => setLog((l) => [`${new Date().toLocaleTimeString()} ${s}`, ...l].slice(0, 40));

  // Build the link for the chosen mode/fault.
  useEffect(() => {
    linkRef.current?.endCall();
    linkRef.current?.detach();
    stats.current = { chunks: 0, bytes: 0, clears: 0, fallbacks: 0, usage: [], starts: [] };
    const link =
      mode === "live"
        ? new SimliLink({ fetchSession: () => fetchSimliSession(), createClient: createSdkClient, reportUsage: (s) => (stats.current.usage.push(s), reportSimliUsage(s)) })
        : new SimliLink({
            fetchSession: async () => {
              await new Promise((r) => setTimeout(r, 150));
              if (fault === "cap") throw new SessionDenied("cap_reached");
              if (fault === "nokey") throw new SessionDenied("unavailable");
              return { sessionToken: "mock-token", remainingMin: 7.5, maxSessionSec: 450 };
            },
            createClient: async (_t, video) => new MockClient(video, stats.current, fault, faceRef.current!),
            reportUsage: async (s) => (stats.current.usage.push(s), 7),
            idleMs: 20_000,
            connectTimeoutMs: 9_000,
          });
    linkRef.current = link;
    if (videoRef.current && audioRef.current) link.attach(videoRef.current, audioRef.current);
    const off = link.subscribe(() => {
      say(`status -> ${link.getStatus()}`);
      bump((n) => n + 1);
    });
    (window as unknown as { __avatarTest: unknown }).__avatarTest = { link, stats: stats.current, speaker: () => speakerRef.current };
    return () => {
      off();
      link.endCall();
      link.detach();
    };
  }, [mode, fault]);

  const snap = useSimliSnapshotOf(linkRef.current);

  const speak = () => {
    const link = linkRef.current!;
    ctxRef.current ??= new AudioContext();
    void ctxRef.current.resume();
    const fb: SpeakerLike = {
      done: Promise.resolve(),
      enqueue: (t) => {
        stats.current.fallbacks++;
        say(`FALLBACK <audio> speaker would say: ${t}`);
      },
      close() {},
      stop() {},
      hold() {},
      level: () => 0,
    };
    speakerRef.current?.stop();
    const sp = new SimliSpeaker(
      {
        link,
        fetchAudio: mode === "live" ? ttsFetcher("en-IN") : async (t) => speechWav(Math.min(6, 1.2 + t.length / 25)),
        decode: audioContextDecoder(ctxRef.current),
        makeFallback: () => fb,
      },
      { onStart: (t) => (stats.current.starts.push(t), say(`onStart: ${t.slice(0, 40)}`)) },
    );
    speakerRef.current = sp;
    link.startCall();
    for (const s of text.split(/(?<=[.!?])\s+/).filter(Boolean)) sp.enqueue(s);
    sp.close();
    void sp.done.then(() => say("reply done"));
  };

  const s = stats.current;
  const btn = "rounded-lg border border-border px-3 py-2 text-sm font-semibold";
  return (
    <main className="mx-auto max-w-3xl space-y-4 px-4 py-5">
      <h1 className="text-2xl font-extrabold">Hosted avatar test</h1>
      <p className="text-sm text-muted">Mock mode runs the whole pipeline against a fake Simli (no key needed). Live mode uses the real SDK and your SIMLI_* variables.</p>
      <div className="flex flex-wrap items-center gap-2 text-sm">
        <label>
          Mode{" "}
          <select value={mode} onChange={(e) => setMode(e.target.value as Mode)} className="rounded border border-border bg-bg px-2 py-1">
            <option value="mock">Mock Simli</option>
            <option value="live">Live Simli (needs keys)</option>
          </select>
        </label>
        <label>
          Fault (mock){" "}
          <select value={fault} onChange={(e) => setFault(e.target.value as Fault)} className="rounded border border-border bg-bg px-2 py-1" disabled={mode === "live"}>
            <option value="none">none</option>
            <option value="cap">monthly cap reached</option>
            <option value="nokey">key missing (503)</option>
            <option value="fail">connection fails</option>
            <option value="slow">connection hangs</option>
          </select>
        </label>
      </div>
      <div className="relative mx-auto aspect-square w-72 overflow-hidden rounded-2xl bg-black">
        <video ref={videoRef} autoPlay playsInline muted poster="/avatar/vigya-v3.jpg" className="h-full w-full object-cover" data-testid="video" />
        <audio ref={audioRef} autoPlay />
        <canvas ref={faceRef} width={288} height={288} className="hidden" />
      </div>
      <dl className="grid grid-cols-2 gap-x-4 gap-y-1 text-sm tabular-nums sm:grid-cols-3">
        <dt>Status</dt>
        <dd data-testid="status">{snap.status}</dd>
        <dt>Minutes left</dt>
        <dd>{snap.remainingMin === null ? "-" : snap.remainingMin.toFixed(1)}</dd>
        <dt>Chunks / audio sent</dt>
        <dd data-testid="chunks">
          {s.chunks} / {(s.bytes / 2 / 16000).toFixed(2)} s
        </dd>
        <dt>Buffer clears</dt>
        <dd data-testid="clears">{s.clears}</dd>
        <dt>Fallbacks</dt>
        <dd data-testid="fallbacks">{s.fallbacks}</dd>
        <dt>Usage reports (s)</dt>
        <dd>{s.usage.join(", ") || "-"}</dd>
      </dl>
      <textarea value={text} onChange={(e) => setText(e.target.value)} rows={2} className="w-full rounded-lg border border-border bg-bg p-2 text-sm" />
      <div className="flex flex-wrap gap-2">
        <button className={btn} onClick={() => ((ctxRef.current ??= new AudioContext()), linkRef.current?.unlockAudio(), linkRef.current?.startCall())} data-testid="connect">
          Start call (pre-warm)
        </button>
        <button className={btn} onClick={speak} data-testid="speak">
          Vigya speaks
        </button>
        <button className={btn} onClick={() => (speakerRef.current?.stop(), say("barge-in: stop()"))} data-testid="barge">
          Barge-in
        </button>
        <button className={btn} onClick={() => linkRef.current?.noteUserSpeech()}>
          Student speaks
        </button>
        <button className={btn} onClick={() => linkRef.current?.endCall()} data-testid="hangup">
          End call
        </button>
      </div>
      <ul className="max-h-56 overflow-auto rounded-lg border border-border p-2 font-mono text-xs" data-testid="log">
        {log.map((l, i) => (
          <li key={i}>{l}</li>
        ))}
      </ul>
    </main>
  );
}
