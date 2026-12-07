// Voice mode: prompt + marker parsing, Sarvam voice mapping, /api/tts/stream, voice routing.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { NOTES_MARKER, SPEAK_MARKER } from "../types";
import { buildMessages, buildVoiceSystemPrompt, sanitizeSpoken, splitNotes, voiceTurnContent } from "../prompts";
import { preconnectSarvam, resetPreconnect, ttsRequestBody, ttsStreamRequestBody, ttsVoice } from "./sarvam";
import { POST as warmPOST } from "@/app/api/warm/route";
import { buildRequestBody, chooseRoute, sarvamProvider, VOICE_MAX_TOKENS } from "./llm";
import { parseChatRequest, resetRateLimits } from "./http";
import { GET as ttsStreamGET } from "@/app/api/tts/stream/route";
import { resetTtsCacheForTests } from "./tts-cache";

const ENV = ["SARVAM_API_KEY", "SARVAM_TTS_MODEL", "SARVAM_TTS_SPEAKER", "SARVAM_TTS_PACE", "REASONING_API_BASE", "REASONING_API_KEY", "REASONING_MODEL"];
beforeEach(() => {
  ENV.forEach((k) => delete process.env[k]);
  resetRateLimits();
});
afterEach(() => {
  ENV.forEach((k) => delete process.env[k]);
  vi.unstubAllGlobals();
});

describe("voice prompt", () => {
  it("asks for plain spoken sentences, then the notes marker", () => {
    const p = buildVoiceSystemPrompt({ language: "hi-IN", exam: "jee" });
    expect(p).toContain(NOTES_MARKER);
    expect(p).not.toContain(SPEAK_MARKER);
    expect(p).toMatch(/1 to 4 sentences/);
    expect(p).toMatch(/Hinglish/);
    expect(p).toMatch(/No .*LaTeX/);
    expect(p).toContain("\\times"); // LaTeX example survives the template literal
  });
  it("buildMessages switches prompt by mode", () => {
    const base = { language: "en-IN" as const, messages: [{ role: "user" as const, content: "hi" }] };
    expect(buildMessages({ ...base, mode: "voice" })[0]!.content).toContain(NOTES_MARKER);
    expect(buildMessages(base)[0]!.content).toContain(SPEAK_MARKER);
  });
  it("splitNotes / sanitizeSpoken / voiceTurnContent", () => {
    expect(splitNotes(`Achha, **F equals m a**. Samjhe?\n${NOTES_MARKER}\n$F = ma$`)).toEqual({ spoken: "Achha, F equals m a. Samjhe?", notes: "$F = ma$" });
    expect(splitNotes("Just talk.")).toEqual({ spoken: "Just talk.", notes: "" });
    expect(sanitizeSpoken("1. Use $$x^2$$ and \\frac 🙂 now")).toBe("Use and now");
    expect(voiceTurnContent("Hello.", "")).toBe("Hello.");
    expect(voiceTurnContent("Hello.", "$x$")).toBe("Hello.\n\n$x$");
  });
  it("parseChatRequest keeps mode voice and defaults to text", () => {
    const ok = { language: "hi-IN", messages: [{ role: "user", content: "hi" }] };
    expect(parseChatRequest({ ...ok, mode: "voice" })).toMatchObject({ mode: "voice" });
    expect(parseChatRequest({ ...ok, mode: "weird" })).toMatchObject({ mode: "text" });
  });
});

describe("ttsVoice", () => {
  it("defaults to bulbul:v3 + simran at pace 1.15 for every language", () => {
    for (const l of ["hi-IN", "en-IN", "ta-IN", "bn-IN"] as const) expect(ttsVoice(l)).toEqual({ model: "bulbul:v3", speaker: "simran", pace: 1.15 });
    expect(ttsRequestBody("x", "hi-IN")).toMatchObject({ language_code: "hi-IN", model: "bulbul:v3", speaker: "simran", pace: 1.15 });
    expect(ttsStreamRequestBody("x", "te-IN")).toEqual({ text: "x", target_language_code: "te-IN", model: "bulbul:v3", speaker: "simran", pace: 1.15, output_audio_codec: "mp3" });
  });
  it("maps v4-flash personas per language and falls back to v3 for Tamil", () => {
    process.env.SARVAM_TTS_MODEL = "bulbul:v4-flash";
    expect(ttsVoice("hi-IN")).toMatchObject({ model: "bulbul:v4-flash", speaker: "ishita_hi_edtech" });
    expect(ttsVoice("en-IN").speaker).toBe("ritu_en_edtech");
    expect(ttsVoice("mr-IN").speaker).toBe("ishita_mr_conversational");
    expect(ttsVoice("kn-IN").speaker).toBe("chaitra_kn_conversation");
    expect(ttsVoice("te-IN").speaker).toBe("kavitha_te_conversation");
    expect(ttsVoice("bn-IN").speaker).toBe("roopa_bn_conversational");
    expect(ttsVoice("ta-IN")).toMatchObject({ model: "bulbul:v3", speaker: "simran" });
  });
  it("honours env overrides and clamps pace", () => {
    process.env.SARVAM_TTS_SPEAKER = "priya";
    process.env.SARVAM_TTS_PACE = "9";
    expect(ttsVoice("hi-IN")).toEqual({ model: "bulbul:v3", speaker: "priya", pace: 2 });
  });
});

describe("GET /api/tts/stream", () => {
  const get = (q: string) => ttsStreamGET(new Request(`http://x/api/tts/stream?${q}`));
  it("503 without a key", async () => {
    expect((await get("text=hi&lang=hi-IN")).status).toBe(503);
  });
  it("validates input", async () => {
    process.env.SARVAM_API_KEY = "sk-test";
    expect((await get("lang=hi-IN")).status).toBe(400);
    expect((await get(`text=${"a".repeat(501)}&lang=hi-IN`)).status).toBe(400);
    expect((await get("text=hi&lang=fr-FR")).status).toBe(400);
  });
  it("pipes Sarvam's audio/mpeg stream through unbuffered", async () => {
    process.env.SARVAM_API_KEY = "sk-test";
    const fetchMock = vi.fn(async () => new Response(new Uint8Array([0xff, 0xfb, 1, 2]), { headers: { "content-type": "audio/mpeg" } }));
    vi.stubGlobal("fetch", fetchMock);
    const res = await get("text=Namaste%20dosto.&lang=hi-IN");
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toBe("audio/mpeg");
    expect(res.headers.get("cache-control")).toContain("no-store");
    expect(Array.from(new Uint8Array(await res.arrayBuffer()))).toEqual([0xff, 0xfb, 1, 2]);
    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("https://api.sarvam.ai/text-to-speech/stream");
    expect(JSON.parse(init.body as string)).toMatchObject({ text: "Namaste dosto.", target_language_code: "hi-IN", speaker: "simran" });
  });
  it("serves a sentence spoken before from the audio cache, without calling the provider", async () => {
    process.env.SARVAM_API_KEY = "sk-test";
    resetTtsCacheForTests();
    const fetchMock = vi.fn(async () => new Response(new Uint8Array([0xff, 0xfb, 7, 7]), { headers: { "content-type": "audio/mpeg" } }));
    vi.stubGlobal("fetch", fetchMock);
    const first = await get("text=Good%20question!&lang=hi-IN");
    expect(first.headers.get("x-brightor-tts-cache")).toBe("miss");
    await first.arrayBuffer(); // the student hears the whole sentence; then it is stored
    await new Promise((r) => setTimeout(r, 0));
    const second = await get("text=good%20%20question!&lang=hi-IN"); // case and spacing do not matter
    expect(second.headers.get("x-brightor-tts-cache")).toBe("hit");
    expect(Array.from(new Uint8Array(await second.arrayBuffer()))).toEqual([0xff, 0xfb, 7, 7]);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    // A different language is a different recording.
    expect((await get("text=Good%20question!&lang=ta-IN")).headers.get("x-brightor-tts-cache")).toBe("miss");
  });
  it("does not store a sentence the student cut off", async () => {
    process.env.SARVAM_API_KEY = "sk-test";
    resetTtsCacheForTests();
    vi.stubGlobal("fetch", vi.fn(async () => new Response(new Uint8Array([1, 2, 3]), { headers: { "content-type": "audio/mpeg" } })));
    const first = await get("text=Cut%20off.&lang=hi-IN");
    await first.body!.cancel();
    await new Promise((r) => setTimeout(r, 0));
    expect((await get("text=Cut%20off.&lang=hi-IN")).headers.get("x-brightor-tts-cache")).toBe("miss");
  });
  it("maps upstream failures and rate-limits generously", async () => {
    process.env.SARVAM_API_KEY = "sk-test";
    resetTtsCacheForTests();
    vi.stubGlobal("fetch", vi.fn(async () => new Response("no", { status: 500 })));
    vi.spyOn(console, "error").mockImplementation(() => {});
    expect((await get("text=hi&lang=hi-IN")).status).toBe(502);
    let limited = 0;
    for (let i = 0; i < 45; i++) if ((await get("text=hi&lang=hi-IN")).status === 429) limited++;
    expect(limited).toBeGreaterThan(0);
    expect(limited).toBeLessThan(10); // burst of 40 allowed
  });
});

describe("voice routing", () => {
  it("uses the fast model even for hard problems, with a low max_tokens", () => {
    process.env.SARVAM_API_KEY = "k";
    const hard = [{ role: "user" as const, content: "Derive the moment of inertia of a solid sphere using ∫ r^2 dm" }];
    expect(chooseRoute(hard, { mode: "simple" })!.primary.id).toBe("sarvam-deep");
    expect(chooseRoute(hard, { voice: true })!.primary.id).toBe("sarvam");
    expect(buildRequestBody(sarvamProvider("fast")!, hard, VOICE_MAX_TOKENS)).toMatchObject({ max_tokens: VOICE_MAX_TOKENS, model: "sarvam-105b-conversations" });
    expect(VOICE_MAX_TOKENS).toBeLessThanOrEqual(800);
  });
});

describe("preconnect", () => {
  it("/api/warm opens warm Sarvam sockets, throttled, never with no key", async () => {
    const fetchMock = vi.fn(async () => new Response("nf", { status: 404 }));
    vi.stubGlobal("fetch", fetchMock);
    resetPreconnect();
    expect(warmPOST(new Request("http://x/api/warm", { method: "POST" })).status).toBe(204);
    expect(fetchMock).not.toHaveBeenCalled();
    process.env.SARVAM_API_KEY = "k";
    warmPOST(new Request("http://x/api/warm", { method: "POST" }));
    preconnectSarvam(2); // throttled
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect((fetchMock.mock.calls[0] as unknown as [string])[0]).toBe("https://api.sarvam.ai/");
  });
});
