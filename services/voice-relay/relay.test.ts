import { afterEach, describe, expect, it } from "vitest";
import type { AddressInfo } from "node:net";
import { audioMessage, createRelay, envConfig, upstreamUrl, type RelayConfig, type UpstreamLike } from "./src/relay.mjs";
import { mintVoiceToken } from "./src/token.mjs";

const SECRET = "relay-test-secret";
const KEY = "sk-test-NOT-A-REAL-KEY";

class FakeUpstream implements UpstreamLike {
  sent: string[] = [];
  closed = false;
  onopen: (() => void) | null = null;
  onmessage: ((e: { data: unknown }) => void) | null = null;
  onclose: ((e?: { code?: number }) => void) | null = null;
  onerror: ((e?: unknown) => void) | null = null;
  constructor(public url: string, public key: string) {}
  send(d: string) {
    this.sent.push(d);
  }
  close() {
    this.closed = true;
  }
}

const cfg = (over: Partial<RelayConfig> = {}): RelayConfig => ({ ...envConfig({ VOICE_RELAY_SECRET: SECRET, SARVAM_API_KEY: KEY }), ...over });

let relays: ReturnType<typeof createRelay>[] = [];
afterEach(() => {
  for (const r of relays) r.close();
  relays = [];
});

async function start(over: Partial<RelayConfig> = {}) {
  const ups: FakeUpstream[] = [];
  const relay = createRelay(cfg(over), {
    connectUpstream: (url, key) => {
      const u = new FakeUpstream(url, key);
      ups.push(u);
      queueMicrotask(() => u.onopen?.());
      return u;
    },
  });
  relays.push(relay);
  await new Promise<void>((r) => relay.server.listen(0, "127.0.0.1", r));
  const port = (relay.server.address() as AddressInfo).port;
  return { relay, ups, url: (q: string) => `ws://127.0.0.1:${port}/stt?${q}`, port };
}

const open = (url: string) =>
  new Promise<{ ws: WebSocket; msgs: string[] }>((resolve, reject) => {
    const ws = new WebSocket(url);
    const msgs: string[] = [];
    ws.onmessage = (e) => msgs.push(String(e.data));
    ws.onopen = () => resolve({ ws, msgs });
    ws.onerror = () => reject(new Error("ws_error"));
  });
const tick = (ms = 40) => new Promise((r) => setTimeout(r, ms));

describe("upstream parameters", () => {
  it("builds the Sarvam realtime URL (codemix for Hindi, fast, linear16 16 kHz)", () => {
    const u = new URL(upstreamUrl({ lang: "hi-IN", silenceMs: 250 }));
    expect(u.origin + u.pathname).toBe("wss://api.sarvam.ai/speech-to-text-realtime/ws");
    expect(Object.fromEntries(u.searchParams)).toEqual({
      language_code: "hi-IN",
      model: "saaras:v3-realtime",
      stream_type: "fast",
      mode: "codemix",
      encoding: "linear16",
      sample_rate: "16000",
      silence_duration_ms: "250",
    });
    expect(new URL(upstreamUrl({ lang: "ta-IN" })).searchParams.get("mode")).toBe("transcribe");
  });
  it("base64-encodes PCM exactly (also for a subarray view)", () => {
    const pcm = new Int16Array([1, -2, 300]);
    const m = JSON.parse(audioMessage(new Uint8Array(pcm.buffer)));
    expect(m.event).toBe("audio_input");
    expect(Buffer.from(m.audio, "base64")).toEqual(Buffer.from(pcm.buffer));
    const view = new Uint8Array(new Uint8Array([9, 9, 1, 0, 2, 0, 9]).buffer, 2, 4);
    expect(Buffer.from(JSON.parse(audioMessage(view)).audio, "base64")).toEqual(Buffer.from([1, 0, 2, 0]));
  });
});

describe("relay", () => {
  it("rejects missing, forged and expired tokens, bad language and bad path", async () => {
    const s = await start();
    const good = mintVoiceToken(SECRET).token;
    const expired = mintVoiceToken(SECRET, 1, Math.floor(Date.now() / 1000) - 100).token;
    const forged = mintVoiceToken("another-secret").token;
    for (const q of ["lang=hi-IN", `token=${forged}&lang=hi-IN`, `token=${expired}&lang=hi-IN`, `token=${good}&lang=xx-XX`, `token=${good}`]) {
      await expect(open(s.url(q))).rejects.toThrow();
    }
    expect(s.ups).toHaveLength(0);
    expect(s.relay.stats.rejected).toBe(5);
  });

  it("bridges audio up and events down, and never leaks the Sarvam key to the browser", async () => {
    const s = await start();
    const { ws, msgs } = await open(s.url(`token=${mintVoiceToken(SECRET).token}&lang=hi-IN`));
    await tick();
    expect(s.ups).toHaveLength(1);
    expect(s.ups[0]!.key).toBe(KEY);
    expect(new URL(s.ups[0]!.url).searchParams.get("language_code")).toBe("hi-IN");
    expect(s.ups[0]!.url).not.toContain(KEY);

    ws.send(new Uint8Array(new Int16Array([5, 6, 7, 8]).buffer));
    ws.send(JSON.stringify({ event: "flush" }));
    ws.send(JSON.stringify({ event: "config.update", language_code: "en-IN" })); // not allowed
    ws.send("not json");
    ws.send(new Uint8Array(3)); // odd byte count: dropped
    await tick();
    expect(s.ups[0]!.sent.map((m) => JSON.parse(m).event)).toEqual(["audio_input", "flush"]);

    s.ups[0]!.onmessage?.({ data: JSON.stringify({ event: "transcript.final", utterance_idx: 0, text: "hello" }) });
    await tick();
    expect(JSON.parse(msgs[0]!)).toMatchObject({ event: "transcript.final", text: "hello" });
    expect(msgs.join("")).not.toContain(KEY);

    ws.send(JSON.stringify({ event: "ping" }));
    await tick();
    expect(msgs.map((m) => JSON.parse(m).event)).toContain("pong");
    ws.close();
  });

  it("queues frames sent before the upstream is open", async () => {
    const ups: FakeUpstream[] = [];
    const relay = createRelay(cfg(), {
      connectUpstream: (url, key) => {
        const u = new FakeUpstream(url, key);
        ups.push(u);
        setTimeout(() => u.onopen?.(), 80);
        return u;
      },
    });
    relays.push(relay);
    await new Promise<void>((r) => relay.server.listen(0, "127.0.0.1", r));
    const { ws } = await open(`ws://127.0.0.1:${(relay.server.address() as AddressInfo).port}/stt?token=${mintVoiceToken(SECRET).token}&lang=en-IN`);
    ws.send(new Uint8Array(4));
    await tick(20);
    expect(ups[0]!.sent).toHaveLength(0);
    await tick(120);
    expect(ups[0]!.sent).toHaveLength(1);
    ws.close();
  });

  it("closes the browser socket when Sarvam goes away, and the upstream when the browser leaves", async () => {
    const s = await start();
    const a = await open(s.url(`token=${mintVoiceToken(SECRET).token}&lang=hi-IN`));
    const closed = new Promise<number>((r) => (a.ws.onclose = (e) => r(e.code)));
    await tick();
    s.ups[0]!.onclose?.({ code: 1003 });
    expect(await closed).toBe(4001);
    expect(s.relay.live).toBe(0);

    const b = await open(s.url(`token=${mintVoiceToken(SECRET).token}&lang=hi-IN`));
    await tick();
    b.ws.close();
    await tick(80);
    expect(s.ups[1]!.closed).toBe(true);
    expect(s.relay.live).toBe(0);
  });

  it("enforces per-IP limits and the origin allow-list", async () => {
    const s = await start({ maxPerIp: 1 });
    const a = await open(s.url(`token=${mintVoiceToken(SECRET).token}&lang=hi-IN`));
    await expect(open(s.url(`token=${mintVoiceToken(SECRET).token}&lang=hi-IN`))).rejects.toThrow();
    a.ws.close();
    await tick(80);
    const again = await open(s.url(`token=${mintVoiceToken(SECRET).token}&lang=hi-IN`));
    again.ws.close();

    const o = await start({ allowedOrigins: ["https://tayyari.example"] });
    // Node's WebSocket sends no Origin header, so an allow-list rejects it.
    await expect(open(o.url(`token=${mintVoiceToken(SECRET).token}&lang=hi-IN`))).rejects.toThrow();
  });

  it("ends a session at the time limit and when the browser goes silent", async () => {
    const s = await start({ maxSessionMs: 120 });
    const a = await open(s.url(`token=${mintVoiceToken(SECRET).token}&lang=hi-IN`));
    const code = await new Promise<number>((r) => (a.ws.onclose = (e) => r(e.code)));
    expect(code).toBe(4002);
    const t = await start({ clientIdleMs: 100 });
    const b = await open(t.url(`token=${mintVoiceToken(SECRET).token}&lang=hi-IN`));
    expect(await new Promise<number>((r) => (b.ws.onclose = (e) => r(e.code)))).toBe(4003);
  });

  it("refuses to start without secrets", () => {
    expect(() => createRelay(cfg({ secret: "" }))).toThrow(/VOICE_RELAY_SECRET/);
    expect(() => createRelay(cfg({ sarvamKey: "" }))).toThrow(/SARVAM_API_KEY/);
  });
});
