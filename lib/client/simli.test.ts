import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { chunkForSimli, pcmLevel, SIMLI_CHUNK_SAMPLES, toSimliPcm } from "./simli-audio";
import { SessionDenied, SimliLink, type ClientFactory, type SimliClientLike, type SessionGrant } from "./simli";
import { SimliSpeaker, type SpeakerLike } from "./simli-speaker";

/* ---------- fakes ---------- */

class FakeClient implements SimliClientLike {
  handlers: Record<string, Array<(d: string) => void>> = {};
  sent: Uint8Array[] = [];
  clears = 0;
  stopped = false;
  startImpl: () => Promise<void> = () => Promise.resolve();
  throwOnSend = false;
  on(ev: string, cb: (d: string) => void) {
    (this.handlers[ev] ??= []).push(cb);
  }
  emit(ev: string, d = "") {
    this.handlers[ev]?.forEach((h) => h(d));
  }
  start() {
    return this.startImpl();
  }
  async stop() {
    this.stopped = true;
  }
  sendAudioData(d: Uint8Array) {
    if (this.throwOnSend) throw "Invalid State, WS Connection 3";
    this.sent.push(d);
  }
  ClearBuffer() {
    this.clears++;
  }
}

const el = {} as unknown as HTMLVideoElement;
const au = {} as unknown as HTMLAudioElement;

function setup(opts: { grant?: () => Promise<SessionGrant>; startImpl?: () => Promise<void>; idleMs?: number; connectTimeoutMs?: number } = {}) {
  const clients: FakeClient[] = [];
  const tokens: string[] = [];
  const reports: number[] = [];
  const createClient: ClientFactory = async (token) => {
    tokens.push(token);
    const c = new FakeClient();
    if (opts.startImpl) c.startImpl = opts.startImpl;
    clients.push(c);
    return c;
  };
  const link = new SimliLink({
    fetchSession: opts.grant ?? (async () => ({ sessionToken: `tok${tokens.length + 1}`, remainingMin: 8 })),
    createClient,
    reportUsage: async (s) => (reports.push(s), 7),
    now: () => Date.now(),
    idleMs: opts.idleMs ?? 20_000,
    connectTimeoutMs: opts.connectTimeoutMs ?? 9_000,
  });
  link.attach(el, au);
  return { link, clients, tokens, reports };
}

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

/* ---------- audio ---------- */

describe("simli audio", () => {
  it("resamples 48 kHz and 44.1 kHz to 16 kHz with the right length and level", () => {
    for (const rate of [48000, 44100, 24000, 22050]) {
      const n = rate; // 1 s of a 440 Hz tone at 0.5 amplitude
      const x = new Float32Array(n);
      for (let i = 0; i < n; i++) x[i] = 0.5 * Math.sin((2 * Math.PI * 440 * i) / rate);
      const pcm = toSimliPcm(x, rate);
      expect(Math.abs(pcm.length - 16000)).toBeLessThanOrEqual(4);
      const peak = Math.max(...Array.from(pcm.slice(200, 4000)).map(Math.abs));
      expect(peak / 32767).toBeGreaterThan(0.45);
      expect(peak / 32767).toBeLessThan(0.52);
    }
  });

  it("chunks PCM16 into 3000-sample (6000-byte) little-endian pieces plus a tail", () => {
    const pcm = new Int16Array(7000);
    pcm[0] = 0x1234;
    pcm[6999] = -2;
    const chunks = chunkForSimli(pcm);
    expect(chunks.map((c) => c.byteLength)).toEqual([6000, 6000, 2000]);
    expect(SIMLI_CHUNK_SAMPLES).toBe(3000);
    expect(chunks[0]![0]).toBe(0x34);
    expect(chunks[0]![1]).toBe(0x12);
    expect(chunks[2]![1998]).toBe(0xfe);
    expect(chunks[2]![1999]).toBe(0xff);
    expect(chunkForSimli(new Int16Array(0))).toEqual([]);
  });

  it("clips and maps loudness to 0..1", () => {
    expect(toSimliPcm(Float32Array.from([2, -2, 0.5]), 16000)).toEqual(Int16Array.from([32767, -32768, 16384]));
    expect(pcmLevel(new Int16Array(100).fill(20000), 0, 100)).toBe(1);
    expect(pcmLevel(new Int16Array(100), 0, 100)).toBe(0);
  });
});

/* ---------- link lifecycle ---------- */

describe("SimliLink lifecycle", () => {
  it("pre-warms on call start, sends audio, and reports usage when the call ends", async () => {
    const { link, clients, tokens, reports } = setup();
    link.startCall();
    expect(link.getStatus()).toBe("connecting");
    await vi.advanceTimersByTimeAsync(10);
    expect(link.getStatus()).toBe("ready");
    expect(tokens).toEqual(["tok1"]);
    expect(link.send(new Uint8Array(6000))).toBe(true);
    expect(clients[0]!.sent).toHaveLength(1);
    await vi.advanceTimersByTimeAsync(12_000);
    link.endCall();
    expect(clients[0]!.stopped).toBe(true);
    expect(link.getStatus()).toBe("off");
    expect(reports).toHaveLength(1);
    expect(reports[0]).toBeGreaterThanOrEqual(12);
    expect(reports[0]).toBeLessThanOrEqual(13);
    await vi.advanceTimersByTimeAsync(5);
    expect(link.snapshot().remainingMin).toBe(7); // server's number wins
  });

  it("hangs up after 20 s without speech in either direction, and speech keeps it open", async () => {
    const { link, clients, reports } = setup();
    link.startCall();
    await vi.advanceTimersByTimeAsync(10);
    await vi.advanceTimersByTimeAsync(15_000);
    link.noteUserSpeech(); // the student talks: timer restarts
    await vi.advanceTimersByTimeAsync(15_000);
    expect(link.getStatus()).toBe("ready");
    link.send(new Uint8Array(100)); // Vigya's audio also counts
    await vi.advanceTimersByTimeAsync(19_000);
    expect(link.getStatus()).toBe("ready");
    await vi.advanceTimersByTimeAsync(2_000);
    expect(link.getStatus()).toBe("idle");
    expect(clients[0]!.stopped).toBe(true);
    expect(reports).toHaveLength(1);
    expect(link.send(new Uint8Array(10))).toBe(false);
  });

  it("reconnects with a fresh token and client when the student speaks again", async () => {
    const { link, clients, tokens } = setup({ idleMs: 1000 });
    link.startCall();
    await vi.advanceTimersByTimeAsync(10);
    await vi.advanceTimersByTimeAsync(1500);
    expect(link.getStatus()).toBe("idle");
    link.noteUserSpeech();
    expect(link.getStatus()).toBe("connecting");
    await vi.advanceTimersByTimeAsync(10);
    expect(link.getStatus()).toBe("ready");
    expect(tokens).toEqual(["tok1", "tok2"]);
    expect(clients).toHaveLength(2);
  });

  it("clear() drops Simli's queue only while connected (barge-in)", async () => {
    const { link, clients } = setup();
    link.clear();
    link.startCall();
    await vi.advanceTimersByTimeAsync(10);
    link.clear();
    expect(clients[0]!.clears).toBe(1);
  });

  it("monthly cap: no client is created and the call stays on the canvas avatar", async () => {
    const { link, clients } = setup({ grant: async () => Promise.reject(new SessionDenied("cap_reached")) });
    link.startCall();
    await vi.advanceTimersByTimeAsync(10);
    expect(link.getStatus()).toBe("capped");
    expect(link.snapshot().remainingMin).toBe(0);
    expect(link.canTry()).toBe(false);
    expect(clients).toHaveLength(0);
    expect(await link.waitReady(1000)).toBe(false);
  });

  it("missing key (503) is remembered; a connection failure is retried on the next call", async () => {
    let mode: "unavailable" | "ok" = "unavailable";
    const a = setup({ grant: async () => (mode === "unavailable" ? Promise.reject(new SessionDenied("unavailable")) : { sessionToken: "t", remainingMin: 5 }) });
    a.link.startCall();
    await vi.advanceTimersByTimeAsync(10);
    expect(a.link.getStatus()).toBe("unavailable");
    mode = "ok";
    a.link.endCall();
    a.link.startCall();
    await vi.advanceTimersByTimeAsync(10);
    expect(a.link.getStatus()).toBe("unavailable");
    expect(a.clients).toHaveLength(0);

    let fail = true;
    const b = setup({ startImpl: () => (fail ? Promise.reject("ERROR: INVALID_FACE_ID") : Promise.resolve()) });
    b.link.startCall();
    await vi.advanceTimersByTimeAsync(10);
    expect(b.link.getStatus()).toBe("failed");
    expect(b.clients[0]!.stopped).toBe(true);
    expect(b.link.canTry()).toBe(false);
    fail = false;
    b.link.endCall();
    b.link.startCall();
    await vi.advanceTimersByTimeAsync(10);
    expect(b.link.getStatus()).toBe("ready");
  });

  it("gives up connecting after the timeout instead of the SDK's long retry loop", async () => {
    const { link, clients } = setup({ startImpl: () => new Promise(() => {}), connectTimeoutMs: 5000 });
    link.startCall();
    await vi.advanceTimersByTimeAsync(4000);
    expect(link.getStatus()).toBe("connecting");
    await vi.advanceTimersByTimeAsync(1500);
    expect(link.getStatus()).toBe("failed");
    expect(clients[0]!.stopped).toBe(true);
  });

  it("a server error event after start ends the session, reports usage and falls back", async () => {
    const { link, clients, reports } = setup();
    link.startCall();
    await vi.advanceTimersByTimeAsync(10);
    await vi.advanceTimersByTimeAsync(3000);
    clients[0]!.emit("error", "CLOSING: session limit");
    expect(link.getStatus()).toBe("failed");
    expect(reports).toHaveLength(1);
    expect(link.send(new Uint8Array(2))).toBe(false);
  });

  it("a send that throws marks the link failed", async () => {
    const { link, clients } = setup();
    link.startCall();
    await vi.advanceTimersByTimeAsync(10);
    clients[0]!.throwOnSend = true;
    expect(link.send(new Uint8Array(2))).toBe(false);
    expect(link.getStatus()).toBe("failed");
  });

  it("ending the call while connecting cancels the connection", async () => {
    let release!: () => void;
    const { link, clients } = setup({ startImpl: () => new Promise<void>((r) => (release = r)) });
    link.startCall();
    await vi.advanceTimersByTimeAsync(10);
    link.endCall();
    release();
    await vi.advanceTimersByTimeAsync(10);
    expect(link.getStatus()).toBe("off");
    expect(clients[0]!.stopped).toBe(true);
  });
});

/* ---------- speaker ---------- */

function tone(rate: number, seconds: number): { samples: Float32Array; rate: number } {
  const n = Math.round(rate * seconds);
  const x = new Float32Array(n);
  for (let i = 0; i < n; i++) x[i] = 0.4 * Math.sin((2 * Math.PI * 300 * i) / rate);
  return { samples: x, rate };
}

function fakeFallback() {
  const texts: string[] = [];
  let resolve!: () => void;
  const fb: SpeakerLike & { texts: string[]; closed: boolean; stopped: boolean; held: boolean | null; finish(): void } = {
    texts,
    closed: false,
    stopped: false,
    held: null,
    done: new Promise<void>((r) => (resolve = r)),
    enqueue: (t) => void texts.push(t),
    close() {
      fb.closed = true;
    },
    stop() {
      fb.stopped = true;
    },
    hold(on) {
      fb.held = on;
    },
    level: () => 0,
    finish: () => resolve(),
  };
  return fb;
}

async function speakerSetup(seconds = 3, opts: { grant?: () => Promise<SessionGrant>; fetchFails?: boolean } = {}) {
  const env = setup({ grant: opts.grant });
  env.link.startCall();
  await vi.advanceTimersByTimeAsync(10);
  const fetched: string[] = [];
  const starts: string[] = [];
  const fb = fakeFallback();
  const sp = new SimliSpeaker(
    {
      link: env.link,
      fetchAudio: async (text) => {
        fetched.push(text);
        if (opts.fetchFails) throw new Error("tts 502");
        return new ArrayBuffer(8);
      },
      decode: async () => tone(24000, seconds),
      makeFallback: () => fb,
      now: () => Date.now(),
      connectWaitMs: 500,
    },
    { onStart: (t) => starts.push(t) },
  );
  return { ...env, sp, fetched, starts, fb };
}

describe("SimliSpeaker", () => {
  it("sends decoded audio as paced 16 kHz chunks, in order, and finishes after playout", async () => {
    const { sp, clients, starts } = await speakerSetup(3);
    sp.enqueue("First sentence.");
    sp.enqueue("Second one.");
    sp.close();
    await vi.advanceTimersByTimeAsync(5);
    const c = clients[0]!;
    // 3 s of audio = 16 chunks of 187.5 ms; only ~1.2 s may be queued ahead of real time.
    expect(c.sent.length).toBeGreaterThan(0);
    expect(c.sent.length).toBeLessThanOrEqual(8);
    expect(c.sent[0]!.byteLength).toBe(6000);
    expect(starts).toEqual(["First sentence."]);
    await vi.advanceTimersByTimeAsync(3200);
    // by now the second sentence has begun (its start callback fires when it is due to play)
    expect(starts).toEqual(["First sentence.", "Second one."]);
    let done = false;
    void sp.done.then(() => (done = true));
    await vi.advanceTimersByTimeAsync(2000);
    expect(done).toBe(false);
    await vi.advanceTimersByTimeAsync(2000);
    expect(done).toBe(true);
    const bytes = c.sent.reduce((n, b) => n + b.byteLength, 0);
    expect(Math.abs(bytes / 2 - 6 * 16000)).toBeLessThan(40);
    expect(c.clears).toBe(0);
  });

  it("prefetches the next sentence while the current one is being played", async () => {
    const { sp, fetched } = await speakerSetup(4);
    sp.enqueue("One.");
    sp.enqueue("Two.");
    sp.enqueue("Three.");
    await vi.advanceTimersByTimeAsync(5);
    // all three are fetched (one request at a time) long before the first has finished playing
    expect(fetched).toEqual(["One.", "Two.", "Three."]);
  });

  it("barge-in: stop() clears Simli's buffer once, stops sending and resolves done", async () => {
    const { sp, clients } = await speakerSetup(6);
    sp.enqueue("A long answer.");
    await vi.advanceTimersByTimeAsync(300);
    const c = clients[0]!;
    const before = c.sent.length;
    expect(before).toBeGreaterThan(0);
    sp.stop();
    expect(c.clears).toBe(1);
    await sp.done;
    await vi.advanceTimersByTimeAsync(5000);
    expect(c.sent.length).toBe(before);
    sp.stop();
    expect(c.clears).toBe(1);
  });

  it("stop() before anything was sent does not touch Simli's buffer", async () => {
    const { sp, clients } = await speakerSetup(2);
    sp.hold(true);
    sp.enqueue("Speculative.");
    await vi.advanceTimersByTimeAsync(50);
    expect(clients[0]!.sent).toHaveLength(0);
    sp.stop();
    expect(clients[0]!.clears).toBe(0);
  });

  it("a held (speculative) reply is prepared but only sent after hold(false)", async () => {
    const { sp, clients, fetched } = await speakerSetup(1);
    sp.hold(true);
    sp.enqueue("Maybe.");
    sp.close();
    await vi.advanceTimersByTimeAsync(100);
    expect(fetched).toEqual(["Maybe."]);
    expect(clients[0]!.sent).toHaveLength(0);
    sp.hold(false);
    await vi.advanceTimersByTimeAsync(5);
    expect(clients[0]!.sent.length).toBeGreaterThan(0);
  });

  it("falls back to the <audio> speaker when the link is not usable", async () => {
    const { sp, fb, clients } = await speakerSetup(2, { grant: async () => Promise.reject(new SessionDenied("cap_reached")) });
    sp.enqueue("Hello there.");
    sp.enqueue("Second.");
    sp.close();
    await vi.advanceTimersByTimeAsync(50);
    expect(clients).toHaveLength(0);
    expect(fb.texts).toEqual(["Hello there.", "Second."]);
    expect(fb.closed).toBe(true);
    let done = false;
    void sp.done.then(() => (done = true));
    fb.finish();
    await vi.advanceTimersByTimeAsync(5);
    expect(done).toBe(true);
  });

  it("falls back when TTS fetch fails, and forwards later sentences and barge-in to the fallback", async () => {
    const { sp, fb } = await speakerSetup(2, { fetchFails: true });
    sp.enqueue("One.");
    await vi.advanceTimersByTimeAsync(20);
    sp.enqueue("Two.");
    expect(fb.texts).toEqual(["One.", "Two."]);
    sp.stop();
    expect(fb.stopped).toBe(true);
  });

  it("hands over mid-reply when the connection drops, without repeating what already played", async () => {
    const { sp, fb, clients, link } = await speakerSetup(2);
    sp.enqueue("Played.");
    await vi.advanceTimersByTimeAsync(5);
    clients[0]!.emit("error", "CLOSING");
    expect(link.getStatus()).toBe("failed");
    sp.enqueue("Next.");
    sp.close();
    await vi.advanceTimersByTimeAsync(4000);
    expect(fb.texts).not.toContain("Played.");
    expect(fb.texts).toContain("Next.");
  });

  it("level() follows the audio that is playing, and is silent after it ends", async () => {
    const { sp } = await speakerSetup(1);
    sp.enqueue("Loud.");
    await vi.advanceTimersByTimeAsync(400);
    expect(sp.level()).toBeGreaterThan(0.2);
    await vi.advanceTimersByTimeAsync(3000);
    for (let i = 0; i < 20; i++) sp.level();
    expect(sp.level()).toBeLessThan(0.02);
  });
});
