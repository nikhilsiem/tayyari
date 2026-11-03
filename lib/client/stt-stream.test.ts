import { afterEach, describe, expect, it, vi } from "vitest";
import { SttStream, streamingEnabled, type SttHandlers } from "./stt-stream";

class FakeSocket {
  readyState = 0;
  binaryType = "blob";
  sent: unknown[] = [];
  onmessage: ((e: { data: unknown }) => void) | null = null;
  onclose: ((e: { code: number; reason: string }) => void) | null = null;
  onerror: (() => void) | null = null;
  constructor(public url: string) {}
  send(d: unknown) {
    this.sent.push(d);
  }
  close() {
    this.readyState = 3;
  }
  emit(o: object) {
    this.onmessage?.({ data: JSON.stringify(o) });
  }
}

function setup() {
  const calls: string[] = [];
  const h: SttHandlers = {
    onSpeechStart: () => calls.push("start"),
    onSpeechEnd: () => calls.push("end"),
    onPartial: (t) => calls.push("partial:" + t),
    onFinal: (t) => calls.push("final:" + t),
    onClose: (i) => calls.push(`close:${i.code}:${i.wasReady}:${i.permanent}`),
  };
  let sock!: FakeSocket;
  const s = new SttStream("hi-IN", h, {
    fetchToken: async () => ({ token: "tok en", url: "wss://relay.example/" }),
    socketFactory: (url) => (sock = new FakeSocket(url)) as unknown as WebSocket,
    connectTimeoutMs: 50,
    pingMs: 10_000,
  });
  return { s, calls, sock: () => sock };
}

afterEach(() => {
  vi.unstubAllEnvs();
  vi.useRealTimers();
});

describe("SttStream", () => {
  it("connects to /stt with the token and language, becomes ready on session.begin", async () => {
    const { s, sock } = setup();
    const p = s.connect();
    await Promise.resolve();
    await Promise.resolve();
    expect(sock().url).toBe("wss://relay.example/stt?token=tok%20en&lang=hi-IN");
    expect(s.isReady).toBe(false);
    sock().readyState = 1;
    sock().emit({ event: "session.begin", request_id: "x" });
    expect(await p).toBe(true);
    expect(s.isReady).toBe(true);
  });

  it("maps server events to handlers and sends PCM as a binary frame of the right size", async () => {
    const { s, calls, sock } = setup();
    const p = s.connect();
    await Promise.resolve();
    await Promise.resolve();
    sock().readyState = 1;
    sock().emit({ event: "session.begin" });
    await p;
    sock().emit({ event: "vad.speech_start" });
    sock().emit({ event: "transcript.partial", text: "hel" });
    sock().emit({ event: "vad.speech_end" });
    sock().emit({ event: "transcript.final", text: "hello?" });
    sock().emit({ event: "pong" });
    expect(calls).toEqual(["start", "partial:hel", "end", "final:hello?"]);
    const pcm = new Int16Array(640).fill(7);
    expect(s.sendPcm(new Int16Array(pcm.buffer, 0, 640))).toBe(true);
    expect((sock().sent[0] as ArrayBuffer).byteLength).toBe(1280);
  });

  it("reports a failed token fetch as a close, permanent for 503", async () => {
    const calls: string[] = [];
    const mk = (permanent: boolean) =>
      new SttStream(
        "en-IN",
        { onSpeechStart() {}, onSpeechEnd() {}, onPartial() {}, onFinal() {}, onClose: (i) => calls.push(`${i.reason}:${i.permanent}`) },
        { fetchToken: async () => Promise.reject(Object.assign(new Error("voice-token 503"), { permanent })) },
      );
    expect(await mk(true).connect()).toBe(false);
    expect(await mk(false).connect()).toBe(false);
    expect(calls).toEqual(["voice-token 503:true", "voice-token 503:false"]);
  });

  it("times out when the relay never answers, and reports wasReady=false once", async () => {
    const { s, calls } = setup();
    expect(await s.connect()).toBe(false);
    expect(calls).toEqual(["close:1006:false:false"]);
  });

  it("reports a drop after ready with wasReady=true, but not an intentional close", async () => {
    const a = setup();
    const p = a.s.connect();
    await Promise.resolve();
    await Promise.resolve();
    a.sock().readyState = 1;
    a.sock().emit({ event: "session.begin" });
    await p;
    a.sock().onclose?.({ code: 4002, reason: "session_limit" });
    expect(a.calls).toEqual(["close:4002:true:false"]);
    expect(a.s.isReady).toBe(false);
    expect(a.s.sendPcm(new Int16Array(4))).toBe(false);

    const b = setup();
    const pb = b.s.connect();
    await Promise.resolve();
    await Promise.resolve();
    b.sock().readyState = 1;
    b.sock().emit({ event: "session.begin" });
    await pb;
    b.s.close();
    expect(b.calls).toEqual([]);
  });
});

describe("streamingEnabled", () => {
  it("follows NEXT_PUBLIC_STREAMING_STT", () => {
    vi.stubEnv("NEXT_PUBLIC_STREAMING_STT", "");
    expect(streamingEnabled()).toBe(false);
    vi.stubEnv("NEXT_PUBLIC_STREAMING_STT", "1");
    expect(streamingEnabled()).toBe(true);
    vi.stubEnv("NEXT_PUBLIC_STREAMING_STT", "true");
    expect(streamingEnabled()).toBe(true);
    vi.stubEnv("NEXT_PUBLIC_STREAMING_STT", "0");
    expect(streamingEnabled()).toBe(false);
  });
});
