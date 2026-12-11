import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { ChatMessage } from "../types";
import { GnaniError, gnaniSpeak, gnaniStatus, gnaniSttFormat, gnaniSttLanguage, gnaniTranscribe, gnaniVoice, ttsBody } from "./gnani";
import { chooseRoute, getProviderConfig, reasoningProvider, sarvamProvider } from "./llm";
import { aiProvider } from "./provider";
import { GET as config } from "@/app/api/config/route";
import { POST as voiceToken } from "@/app/api/voice-token/route";
import { GET as ttsStream } from "@/app/api/tts/stream/route";
import { resetRateLimits } from "./http";

const KEYS = ["AI_PROVIDER", "SARVAM_API_KEY", "GNANI_API_KEY", "GNANI_TTS_VOICE", "GNANI_TTS_SPEED", "REASONING_API_BASE", "REASONING_API_KEY", "REASONING_MODEL", "REASONING_VISION", "VOICE_RELAY_SECRET", "VOICE_RELAY_URL"];
beforeEach(() => {
  KEYS.forEach((k) => delete process.env[k]);
  resetRateLimits();
});
afterEach(() => vi.unstubAllGlobals());

const groq = () => Object.assign(process.env, { REASONING_API_BASE: "https://api.groq.com/openai/v1", REASONING_API_KEY: "g", REASONING_MODEL: "openai/gpt-oss-120b" });
const msgs = (content: string, image?: string): ChatMessage[] => [{ role: "system", content: "s" }, { role: "user", content, ...(image ? { image } : {}) }];

describe("AI_PROVIDER flag", () => {
  it("defaults to free; only 'sarvam' switches", () => {
    expect(aiProvider()).toBe("free");
    process.env.AI_PROVIDER = "bogus";
    expect(aiProvider()).toBe("free");
    process.env.AI_PROVIDER = " Sarvam ";
    expect(aiProvider()).toBe("sarvam");
  });

  it("free: Sarvam is ignored even with its key; speech needs GNANI_API_KEY; LLM needs REASONING_*", () => {
    process.env.SARVAM_API_KEY = "s";
    expect(sarvamProvider("fast")).toBeNull();
    expect(getProviderConfig()).toEqual({ serverLLM: false, serverSTT: false, serverTTS: false, vision: false });
    expect(chooseRoute(msgs("hi"))).toBeNull();
    process.env.GNANI_API_KEY = "gn";
    expect(getProviderConfig()).toEqual({ serverLLM: false, serverSTT: true, serverTTS: true, vision: false });
    groq();
    expect(getProviderConfig()).toEqual({ serverLLM: true, serverSTT: true, serverTTS: true, vision: false }); // gpt-oss: no vision
    process.env.REASONING_MODEL = "gemini-2.5-flash";
    expect(getProviderConfig().vision).toBe(true);
  });

  it("free: every route is the reasoning provider, with no cascade plan", () => {
    process.env.SARVAM_API_KEY = "s";
    groq();
    const hard = "JEE Advanced: find the moment of inertia of a rod 12 kg 3 m about an axis at 1 m, integrate ∫ x^2 dx and then find the torque";
    for (const opts of [{}, { voice: true }, { mode: "simple" as const }, { forceHard: true }]) {
      const r = chooseRoute(msgs(hard), opts)!;
      expect(r.primary.id).toBe("reasoning");
      expect(r.fallback).toBeNull();
      expect(r.plan).toBeUndefined();
    }
    const photo = chooseRoute(msgs("solve", "data:image/png;base64,AAAA"))!;
    expect(photo.primary.id).toBe("reasoning");
    expect(photo.imagesDropped).toBe(true); // gpt-oss cannot see images
    expect(reasoningProvider()!.extra).toEqual({ reasoning_effort: "low" });
  });

  it("sarvam mode: today's behaviour", () => {
    process.env.AI_PROVIDER = "sarvam";
    process.env.SARVAM_API_KEY = "s";
    process.env.GNANI_API_KEY = "gn";
    expect(getProviderConfig()).toEqual({ serverLLM: true, serverSTT: true, serverTTS: true, vision: true });
    expect(chooseRoute(msgs("hi"))!.primary.id).toBe("sarvam");
    expect(reasoningProvider()).toBeNull();
    groq();
    expect(reasoningProvider()!.extra).toBeUndefined();
  });

  it("/api/config follows the mode; /api/voice-token needs the relay settings, in free mode too (the relay picks the vendor)", async () => {
    process.env.GNANI_API_KEY = "gn";
    expect(await config().json()).toEqual({ serverLLM: false, serverSTT: true, serverTTS: true, vision: false });
    const req = () => new Request("http://x/api/voice-token", { method: "POST" });
    expect(voiceToken(req()).status).toBe(503); // no relay configured
    Object.assign(process.env, { VOICE_RELAY_SECRET: "x".repeat(32), VOICE_RELAY_URL: "wss://r.example" });
    expect(voiceToken(req()).status).toBe(200); // free mode
    process.env.AI_PROVIDER = "sarvam";
    expect(voiceToken(req()).status).toBe(200);
  });
});

describe("Gnani requests", () => {
  const audioRes = (status = 200, body: BodyInit = new Uint8Array([1, 2, 3]), type = "audio/mpeg") => new Response(body, { status, headers: { "content-type": type } });

  it("TTS: JSON body, header, mp3, persona voice, env overrides", async () => {
    process.env.GNANI_API_KEY = "gn-key";
    const f = vi.fn(async () => audioRes());
    vi.stubGlobal("fetch", f);
    const out = await gnaniSpeak("नमस्ते", "hi-IN");
    expect(out.contentType).toBe("audio/mpeg");
    expect([...out.audio]).toEqual([1, 2, 3]);
    const [url, init] = f.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("https://api.vachana.ai/api/v1/tts/inference");
    expect((init.headers as Record<string, string>)["X-API-Key-ID"]).toBe("gn-key");
    expect(JSON.parse(init.body as string)).toEqual({
      text: "नमस्ते",
      voice: "Vasudha",
      model: "timbre-v3.0",
      language: "hi-IN",
      speed: 1.1,
      audio_config: { sample_rate: 24000, num_channels: 1, sample_width: 2, encoding: "linear_pcm", container: "mp3" },
    });
    process.env.GNANI_TTS_VOICE = "Lakshmi";
    process.env.GNANI_TTS_SPEED = "3";
    expect(gnaniVoice()).toMatchObject({ voice: "Lakshmi", speed: 1.15 });
    expect(ttsBody("x", "ta-IN").language).toBe("ta-IN");
  });

  it("STT: multipart field names, model, format, header", async () => {
    process.env.GNANI_API_KEY = "gn-key";
    const f = vi.fn(async () => Response.json({ success: true, transcript: " hello ", detected_language_code: "hi-IN" }));
    vi.stubGlobal("fetch", f);
    const out = await gnaniTranscribe(new Blob(["RIFF"], { type: "audio/wav" }), "hi-IN", "speech.wav");
    expect(out).toEqual({ text: "hello", language: "hi-IN", supported: true });
    const [url, init] = f.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("https://api.vachana.ai/stt/v3");
    expect((init.headers as Record<string, string>)["X-API-Key-ID"]).toBe("gn-key");
    const form = init.body as FormData;
    expect(form.get("audio_file")).toBeInstanceOf(Blob);
    expect((form.get("audio_file") as File).name).toBe("speech.wav");
    expect(form.get("language_code")).toBe("hi-IN,en-IN");
    expect(form.get("model")).toBe("prisma-v3.0");
    expect(form.get("format")).toBe("codemix");
  });

  it("maps our languages", () => {
    expect(gnaniSttLanguage("hi-IN")).toBe("hi-IN,en-IN");
    // English listens for every Indian language (a bare en-IN hint turned Bengali into romanised English)
    expect(gnaniSttLanguage("en-IN")).toBe("indic-auto");
    expect(gnaniSttFormat("en-IN")).toBe("transcribe");
    for (const l of ["ta-IN", "te-IN", "mr-IN", "bn-IN", "kn-IN"] as const) {
      expect(gnaniSttLanguage(l)).toBe(l);
      expect(gnaniSttFormat(l)).toBe("transcribe");
    }
  });

  it("maps errors: 401/402/403 -> 503, 429 -> 429 (after one retry), others 502; no key -> 503", async () => {
    process.env.GNANI_API_KEY = "gn-key";
    expect([401, 402, 403, 429, 500, 400].map(gnaniStatus)).toEqual([503, 503, 503, 429, 502, 502]);
    for (const [up, want] of [[401, 503], [402, 503], [500, 502]] as const) {
      vi.stubGlobal("fetch", vi.fn(async () => new Response("{}", { status: up })));
      await expect(gnaniSpeak("hi", "en-IN")).rejects.toMatchObject({ status: want });
    }
    const f = vi.fn(async () => new Response("{}", { status: 429 }));
    vi.stubGlobal("fetch", f);
    vi.useFakeTimers();
    try {
      const p = expect(gnaniTranscribe(new Blob(["x"]), "en-IN")).rejects.toMatchObject({ status: 429 });
      await vi.advanceTimersByTimeAsync(10_000);
      await p;
    } finally {
      vi.useRealTimers();
    }
    expect(f).toHaveBeenCalledTimes(6); // the first try and 5 back-off retries
    delete process.env.GNANI_API_KEY;
    await expect(gnaniSpeak("hi", "en-IN")).rejects.toBeInstanceOf(GnaniError);
  });

  it("retries a 429 (another voice request was still running) and then succeeds", async () => {
    process.env.GNANI_API_KEY = "gn-key";
    let n = 0;
    vi.stubGlobal("fetch", vi.fn(async () => (++n < 3 ? new Response("{}", { status: 429 }) : audioRes())));
    vi.useFakeTimers();
    try {
      const p = gnaniSpeak("hello", "en-IN");
      await vi.advanceTimersByTimeAsync(4000);
      await expect(p).resolves.toHaveProperty("audio");
    } finally {
      vi.useRealTimers();
    }
    expect(n).toBe(3);
  });

  it("/api/tts/stream returns the Gnani audio with its content type, and 503 without a key", async () => {
    const url = "http://x/api/tts/stream?text=Hello%20there&lang=en-IN";
    expect((await ttsStream(new Request(url))).status).toBe(503);
    process.env.GNANI_API_KEY = "gn-key";
    vi.stubGlobal("fetch", vi.fn(async () => audioRes()));
    const res = await ttsStream(new Request(url));
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toBe("audio/mpeg");
    expect(new Uint8Array(await res.arrayBuffer()).length).toBe(3);
  });
});

import { createSseAudioParser, gnaniTtsMode } from "./gnani";
import { cleanWhisperText, groqSttModel, sttProvider, useGroqStt } from "./groq-stt";

describe("Gnani SSE audio parser", () => {
  const ev = (event: string, data: unknown) => `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`;
  const b64 = (s: string) => Buffer.from(s).toString("base64");
  it("decodes chunks across arbitrary network splits and detects completion", () => {
    const text = ev("start", { status: "streaming_started" }) + ev("chunk", { chunk_index: 1, audio: b64("abc"), is_final: false }) + ev("chunk", { chunk_index: 2, audio: b64("de"), is_final: false }) + ev("complete", { chunk_index: 3, audio: "", is_final: true });
    for (const cut of [1, 7, 40, 90, text.length - 3]) {
      const p = createSseAudioParser();
      const got = [...p.push(text.slice(0, cut)), ...p.push(text.slice(cut))].map((u) => Buffer.from(u).toString());
      expect(got.join("")).toBe("abcde");
      expect(p.complete).toBe(true);
    }
  });
  it("throws on an error event", () => {
    const p = createSseAudioParser();
    expect(() => p.push(ev("error", { type: "error", message: "bad text" }))).toThrow(/bad text/);
  });
  it("GNANI_TTS_MODE: sse by default, rest on request", () => {
    delete process.env.GNANI_TTS_MODE;
    expect(gnaniTtsMode()).toBe("sse");
    process.env.GNANI_TTS_MODE = " REST ";
    expect(gnaniTtsMode()).toBe("rest");
    delete process.env.GNANI_TTS_MODE;
  });
});

describe("STT_PROVIDER", () => {
  const set = (o: Record<string, string | undefined>) => Object.entries(o).forEach(([k, v]) => (v === undefined ? delete process.env[k] : (process.env[k] = v)));
  const groqEnv = { REASONING_API_BASE: "https://api.groq.com/openai/v1", REASONING_API_KEY: "g" };
  afterEach(() => set({ STT_PROVIDER: undefined, GROQ_STT_MODEL: undefined, REASONING_API_BASE: undefined, REASONING_API_KEY: undefined }));
  it("defaults to gnani; groq and auto are explicit", () => {
    expect(sttProvider()).toBe("gnani");
    set({ STT_PROVIDER: " Groq " });
    expect(sttProvider()).toBe("groq");
    set({ STT_PROVIDER: "bogus" });
    expect(sttProvider()).toBe("gnani");
  });
  it("routes by language, and only when the reasoning provider is Groq", () => {
    set({ ...groqEnv, STT_PROVIDER: "gnani" });
    expect(useGroqStt("hi-IN")).toBe(false);
    set({ STT_PROVIDER: "groq" });
    expect(useGroqStt("ta-IN")).toBe(true);
    set({ STT_PROVIDER: "auto" });
    expect(useGroqStt("hi-IN")).toBe(true);
    expect(useGroqStt("en-IN")).toBe(true);
    expect(useGroqStt("ta-IN")).toBe(false);
    set({ REASONING_API_BASE: "https://api.example.com/v1" });
    expect(useGroqStt("hi-IN")).toBe(false);
    set({ REASONING_API_BASE: undefined });
    expect(useGroqStt("hi-IN")).toBe(false);
  });
  it("model default and Whisper hallucination filter", () => {
    expect(groqSttModel()).toBe("whisper-large-v3");
    expect(cleanWhisperText("Thank you.")).toBe("");
    expect(cleanWhisperText("  you ")).toBe("");
    expect(cleanWhisperText(" बल क्या है? ")).toBe("बल क्या है?");
  });
});
