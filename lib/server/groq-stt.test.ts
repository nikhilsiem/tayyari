import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { groqDetect, groqForced, groqTranscribe, sttProvider, useGroqStt } from "./groq-stt";

const KEYS = ["REASONING_API_BASE", "REASONING_API_KEY", "GROQ_STT_BASE", "GROQ_STT_KEY", "GROQ_STT_MODEL", "STT_PROVIDER"];
const saved: Record<string, string | undefined> = {};
beforeEach(() => {
  for (const k of KEYS) (saved[k] = process.env[k]), delete process.env[k];
  process.env.REASONING_API_BASE = "https://api.groq.com/openai/v1/";
  process.env.REASONING_API_KEY = "gk";
});
afterEach(() => {
  vi.unstubAllGlobals();
  for (const k of KEYS) (saved[k] === undefined ? delete process.env[k] : (process.env[k] = saved[k]));
});
const URDU = "جب زخمیوں کو";
const HINDI = "जब घायलों को";
const call = (f: ReturnType<typeof vi.fn>, i = 0) => f.mock.calls[i] as unknown as [string, RequestInit];

describe("Whisper requests", () => {
  it("detect: language left open, verbose_json, model, temperature 0, bearer key, POST to /audio/transcriptions", async () => {
    const f = vi.fn(async () => Response.json({ text: " what is force ", language: "english" }));
    vi.stubGlobal("fetch", f);
    expect(await groqDetect(new Blob(["RIFF"]), "a.wav")).toMatchObject({ text: "what is force", detected: "english", language: "en-IN", retry: null });
    const [url, init] = call(f);
    expect(url).toBe("https://api.groq.com/openai/v1/audio/transcriptions");
    expect(init.method).toBe("POST");
    expect((init.headers as Record<string, string>).Authorization).toBe("Bearer gk");
    const form = init.body as FormData;
    expect((form.get("file") as File).name).toBe("a.wav");
    expect([form.get("model"), form.get("language"), form.get("response_format"), form.get("temperature")]).toEqual(["whisper-large-v3", null, "verbose_json", "0"]);
  });
  it("forced: two-letter language and plain json", async () => {
    const f = vi.fn(async () => Response.json({ text: "hello" }));
    vi.stubGlobal("fetch", f);
    expect(await groqForced(new Blob(["x"]), "en-IN")).toEqual({ text: "hello", language: "en-IN" });
    const form = call(f)[1].body as FormData;
    expect([form.get("language"), form.get("response_format")]).toEqual(["en", "json"]);
    await groqForced(new Blob(["x"]), "hi-IN");
    expect((call(f, 1)[1].body as FormData).get("language")).toBe("hi");
  });
  it("errors: not configured is 503 with no request; 429 stays 429; others are 502", async () => {
    const f = vi.fn(async () => new Response("busy", { status: 429 }));
    vi.stubGlobal("fetch", f);
    await expect(groqDetect(new Blob(["x"]))).rejects.toMatchObject({ status: 429 });
    f.mockImplementation(async () => new Response("bad", { status: 500 }));
    await expect(groqDetect(new Blob(["x"]))).rejects.toMatchObject({ status: 502 });
    delete process.env.REASONING_API_KEY;
    f.mockClear();
    await expect(groqDetect(new Blob(["x"]))).rejects.toMatchObject({ status: 503, message: "groq_stt_not_configured" });
    process.env.REASONING_API_KEY = "gk";
    process.env.REASONING_API_BASE = "https://example.com/v1";
    await expect(groqDetect(new Blob(["x"]))).rejects.toMatchObject({ status: 503 });
    expect(f).not.toHaveBeenCalled();
  });
  it("provider: gnani by default; groq and auto read from STT_PROVIDER; auto uses Whisper for Hindi and English only", () => {
    expect(sttProvider()).toBe("gnani");
    expect(useGroqStt("hi-IN")).toBe(false);
    process.env.STT_PROVIDER = " Auto ";
    expect(sttProvider()).toBe("auto");
    expect([useGroqStt("hi-IN"), useGroqStt("en-IN"), useGroqStt("ta-IN")]).toEqual([true, true, false]);
    process.env.STT_PROVIDER = "groq";
    expect(useGroqStt("ta-IN")).toBe(true);
    delete process.env.REASONING_API_KEY;
    expect(useGroqStt("hi-IN")).toBe(false);
    process.env.STT_PROVIDER = "other";
    expect(sttProvider()).toBe("gnani");
  });
});

describe("teacher recordings (groqTranscribe)", () => {
  it("English: one call; Urdu script: Hindi forced once, kept only if it comes back in Devanagari", async () => {
    let forced = HINDI;
    const f = vi.fn(async (_u: string, init: RequestInit) =>
      Response.json((init.body as FormData).get("language") === "hi" ? { text: forced } : { text: URDU, language: "urdu" }),
    );
    vi.stubGlobal("fetch", f);
    expect(await groqTranscribe(new Blob(["x"]))).toEqual({ text: HINDI, language: "hi-IN" });
    expect(f).toHaveBeenCalledTimes(2);
    forced = URDU + "!";
    expect(await groqTranscribe(new Blob(["x"]))).toEqual({ text: URDU, language: "hi-IN" });
    f.mockImplementation(async () => Response.json({ text: "notes", language: "english" }));
    f.mockClear();
    expect(await groqTranscribe(new Blob(["x"]))).toEqual({ text: "notes", language: "en-IN" });
    expect(f).toHaveBeenCalledTimes(1);
    f.mockImplementation(async () => Response.json({ text: "", language: "urdu" }));
    f.mockClear();
    expect(await groqTranscribe(new Blob(["x"]))).toEqual({ text: "", language: "hi-IN" });
    expect(f).toHaveBeenCalledTimes(1);
  });
});

describe("noise", () => {
  it("Whisper's silence rule: every segment likely silent and unsure", async () => {
    const { noSpeech } = await import("./groq-stt");
    expect(noSpeech([{ no_speech_prob: 0.9, avg_logprob: -1.4 }])).toBe(true);
    expect(noSpeech([{ no_speech_prob: 0.9, avg_logprob: -1.4 }, { no_speech_prob: 0.1, avg_logprob: -0.2 }])).toBe(false);
    expect(noSpeech([{ no_speech_prob: 0.9, avg_logprob: -0.3 }])).toBe(false);
    expect(noSpeech([{ no_speech_prob: 0.4, avg_logprob: -1.4 }])).toBe(false);
    expect(noSpeech([])).toBe(false);
    expect(noSpeech(undefined)).toBe(false);
  });
});

describe("translation", () => {
  it("posts to /audio/translations with whisper-large-v3 and no language, whatever the transcription model", async () => {
    process.env.REASONING_API_BASE = "https://api.groq.com/openai/v1";
    process.env.REASONING_API_KEY = "k";
    process.env.GROQ_STT_MODEL = "whisper-large-v3-turbo";
    const f = vi.fn(async (_u: string, _i: RequestInit) => Response.json({ text: "the members" }));
    vi.stubGlobal("fetch", f);
    const { groqTranslate } = await import("./groq-stt");
    expect(await groqTranslate(new Blob(["RIFF"]), "s.wav")).toEqual({ text: "the members", language: "en-IN" });
    const [u, init] = f.mock.calls[0] as unknown as [string, RequestInit];
    expect(u).toBe("https://api.groq.com/openai/v1/audio/translations");
    const form = init.body as FormData;
    expect(form.get("model")).toBe("whisper-large-v3");
    expect(form.get("language")).toBeNull();
    expect(form.get("response_format")).toBe("json");
  });
});
