import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { ChatMessage } from "../types";
import { backupProvider, chooseRoute, getProviderConfig, isHardQuery, parseSSE, streamChat } from "./llm";

const KEYS = ["SARVAM_API_KEY", "REASONING_API_BASE", "REASONING_API_KEY", "REASONING_MODEL", "REASONING_VISION", "SARVAM_CHAT_MODEL", "BACKUP_API_BASE", "BACKUP_API_KEY", "BACKUP_MODEL", "BACKUP_VISION_MODEL", "LLM_BACKUP"];
beforeEach(() => KEYS.forEach((k) => delete process.env[k]));
afterEach(() => vi.unstubAllGlobals());

function sse(lines: string[]): ReadableStream<Uint8Array> {
  const enc = new TextEncoder();
  const text = lines.map((l) => `data: ${l}\n\n`).join("");
  // Split mid-line to exercise buffering.
  const a = text.slice(0, 37);
  const b = text.slice(37);
  return new ReadableStream({
    start(c) {
      c.enqueue(enc.encode(a));
      c.enqueue(enc.encode(b));
      c.close();
    },
  });
}
const chunk = (content: string, extra: Record<string, unknown> = {}) => JSON.stringify({ object: "chat.completion.chunk", choices: [{ index: 0, delta: { content, ...extra } }] });
const user = (content: string, image?: string): ChatMessage[] => [{ role: "system", content: "sys" }, { role: "user", content, ...(image ? { image } : {}) }];

describe("provider config", () => {
  it("reports all false with no keys", () => {
    expect(getProviderConfig()).toEqual({ serverLLM: false, serverSTT: false, serverTTS: false, vision: false });
    expect(chooseRoute(user("hi"))).toBeNull();
  });
  it("Sarvam enables LLM, STT, TTS and photo reading (hosted vision model)", () => {
    process.env.SARVAM_API_KEY = "k";
    expect(getProviderConfig()).toEqual({ serverLLM: true, serverSTT: true, serverTTS: true, vision: true });
  });
  it("reasoning provider enables LLM and vision", () => {
    Object.assign(process.env, { REASONING_API_BASE: "https://api.groq.com/openai/v1/", REASONING_API_KEY: "g", REASONING_MODEL: "openai/gpt-oss-120b" });
    expect(getProviderConfig()).toEqual({ serverLLM: true, serverSTT: false, serverTTS: false, vision: false }); // gpt-oss is text-only
    process.env.REASONING_MODEL = "gemini-2.5-flash";
    expect(getProviderConfig().vision).toBe(true);
    process.env.REASONING_VISION = "false";
    expect(getProviderConfig().vision).toBe(false);
  });
});

describe("routing", () => {
  beforeEach(() => {
    Object.assign(process.env, { SARVAM_API_KEY: "k", REASONING_API_BASE: "https://r.example/v1", REASONING_API_KEY: "g", REASONING_MODEL: "m" });
  });
  it("uses Sarvam for normal questions, reasoning for hard ones and images", () => {
    expect(chooseRoute(user("What is photosynthesis?"))!.primary.id).toBe("sarvam");
    const hard = "Evaluate the integral ∫ x^2 sin x dx from 0 to π and derive the result using integration by parts";
    expect(isHardQuery(hard)).toBe(true);
    expect(chooseRoute(user(hard), { mode: "simple" })!.primary.id).toBe("reasoning");
    // Photos go to Sarvam's hosted vision model first; the reasoning provider (if it can see) is the fallback.
    const photo = chooseRoute(user("solve", "data:image/png;base64,AA"))!;
    expect(photo.primary.id).toBe("sarvam-vision");
    expect(photo.imagesDropped).toBe(false);
  });
  it("drops images only when there is no vision provider at all", () => {
    delete process.env.SARVAM_API_KEY;
    Object.assign(process.env, { REASONING_API_BASE: "https://api.groq.com/openai/v1/", REASONING_API_KEY: "g", REASONING_MODEL: "openai/gpt-oss-120b" });
    expect(chooseRoute(user("solve", "data:image/png;base64,AA"))).toMatchObject({ imagesDropped: true });
  });
});

describe("parseSSE", () => {
  it("yields content and ignores reasoning fields and [DONE]", async () => {
    const out: string[] = [];
    for await (const c of parseSSE(sse([chunk("", { reasoning_content: "hmm" }), chunk("Hello"), chunk(" world"), "[DONE]", chunk("after")]))) out.push(c);
    expect(out.join("")).toBe("Hello world");
  });
});

describe("streamChat with mocked fetch", () => {
  it("sends the Sarvam request shape and strips <think>", async () => {
    process.env.SARVAM_API_KEY = "sk-test";
    const fetchMock = vi.fn(async () => new Response(sse([chunk("<think>plan"), chunk("</think>Answer"), chunk(" here"), "[DONE]"]), { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);
    const { provider, stream } = await streamChat(user("What is a mole?"));
    let text = "";
    for await (const t of stream) text += t;
    expect(text).toBe("Answer here");
    expect(provider.id).toBe("sarvam");
    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("https://api.sarvam.ai/v1/chat/completions");
    expect((init.headers as Record<string, string>)["api-subscription-key"]).toBe("sk-test");
    const body = JSON.parse(init.body as string);
    expect(body).toMatchObject({ model: "sarvam-105b-conversations", stream: true });
    expect(body.messages).toEqual([{ role: "system", content: "sys" }, { role: "user", content: "What is a mole?" }]);
  });
  it("sends images as OpenAI image_url parts to the reasoning provider with a Bearer token", async () => {
    Object.assign(process.env, { REASONING_API_BASE: "https://api.groq.com/openai/v1", REASONING_API_KEY: "g", REASONING_MODEL: "meta-llama/llama-4-scout-17b-16e-instruct" });
    const fetchMock = vi.fn(async () => new Response(sse([chunk("ok"), "[DONE]"])));
    vi.stubGlobal("fetch", fetchMock);
    const { stream } = await streamChat(user("solve this", "data:image/jpeg;base64,AAAA"));
    for await (const _ of stream) void _;
    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("https://api.groq.com/openai/v1/chat/completions");
    expect(JSON.parse(init.body as string).model).toBe("meta-llama/llama-4-scout-17b-16e-instruct");
    expect((init.headers as Record<string, string>).Authorization).toBe("Bearer g");
    const body = JSON.parse(init.body as string);
    expect(body.messages[1].content).toEqual([
      { type: "text", text: "solve this" },
      { type: "image_url", image_url: { url: "data:image/jpeg;base64,AAAA" } },
    ]);
  });
  it("falls back to the second provider when the first fails", async () => {
    Object.assign(process.env, { SARVAM_API_KEY: "k", REASONING_API_BASE: "https://r.example/v1", REASONING_API_KEY: "g", REASONING_MODEL: "m" });
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(new Response("down", { status: 500 }))
      .mockResolvedValueOnce(new Response(sse([chunk("from fallback"), "[DONE]"])));
    vi.stubGlobal("fetch", fetchMock);
    const { provider, stream } = await streamChat(user("What is a mole?"));
    let text = "";
    for await (const t of stream) text += t;
    expect(provider.id).toBe("reasoning");
    expect(text).toBe("from fallback");
  });
  it("tries the backup provider when the only routed provider is busy (429)", async () => {
    Object.assign(process.env, {
      REASONING_API_BASE: "https://api.groq.com/openai/v1", REASONING_API_KEY: "g", REASONING_MODEL: "openai/gpt-oss-120b",
      BACKUP_API_BASE: "https://backup.example/v1/", BACKUP_API_KEY: "b", BACKUP_MODEL: "openai/gpt-oss-120b",
    });
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(new Response("rate limited", { status: 429 }))
      .mockResolvedValueOnce(new Response(sse([chunk("from backup"), "[DONE]"])));
    vi.stubGlobal("fetch", fetchMock);
    const { provider, stream } = await streamChat(user("What is a mole?"));
    let text = "";
    for await (const t of stream) text += t;
    expect(provider.id).toBe("backup");
    expect(text).toBe("from backup");
    const [url, init] = fetchMock.mock.calls[1] as unknown as [string, RequestInit];
    expect(url).toBe("https://backup.example/v1/chat/completions");
    expect((init.headers as Record<string, string>).Authorization).toBe("Bearer b");
  });
  it("backup: photos use BACKUP_VISION_MODEL, or no backup when it cannot see", () => {
    Object.assign(process.env, { BACKUP_API_BASE: "https://b/v1", BACKUP_API_KEY: "b", BACKUP_MODEL: "openai/gpt-oss-120b" });
    expect(backupProvider(false)?.model).toBe("openai/gpt-oss-120b");
    expect(backupProvider(true)).toBeNull();
    process.env.BACKUP_VISION_MODEL = "vision-model";
    expect(backupProvider(true)).toMatchObject({ model: "vision-model", vision: true });
  });
  it("backup: LLM_BACKUP=sarvam uses Sarvam chat even in free mode; nothing set means no backup", () => {
    expect(backupProvider()).toBeNull();
    const mode = process.env.AI_PROVIDER;
    Object.assign(process.env, { LLM_BACKUP: "sarvam", SARVAM_API_KEY: "k", AI_PROVIDER: "free" });
    try {
      expect(backupProvider()).toMatchObject({ id: "backup", model: "sarvam-105b-conversations" });
      expect(backupProvider(true)).toMatchObject({ vision: true });
    } finally {
      if (mode === undefined) delete process.env.AI_PROVIDER;
      else process.env.AI_PROVIDER = mode;
    }
  });
  it("throws a 503 LLMError when nothing is configured", async () => {
    await expect(streamChat(user("hi"))).rejects.toMatchObject({ status: 503 });
  });
});

describe("nonEmpty", () => {
  async function* gen(parts: string[]) {
    for (const p of parts) yield p;
  }
  it("returns null when the stream has no text", async () => {
    const { nonEmpty } = await import("./llm");
    expect(await nonEmpty(gen(["", ""]))).toBeNull();
  });
  it("keeps the first chunk and the rest", async () => {
    const { nonEmpty } = await import("./llm");
    const s = await nonEmpty(gen(["", "a", "b"]));
    let out = "";
    for await (const c of s!) out += c;
    expect(out).toBe("ab");
  });
});

describe("Sarvam-only routing", () => {
  const saved = { ...process.env };
  beforeEach(() => {
    for (const k of KEYS) delete process.env[k];
    process.env.SARVAM_API_KEY = "test";
  });
  afterEach(() => {
    process.env = { ...saved };
  });
  it("uses the fast conversations model for ordinary doubts", () => {
    const r = chooseRoute([{ role: "user", content: "Newton ka doosra niyam kya hai?" }])!;
    expect(r.primary.model).toBe("sarvam-105b-conversations");
    expect(r.fallback).toBeNull();
  });
  it("ROUTER_MODE=simple: uses the reasoning model for keyword-hard problems, falling back to the fast one", () => {
    const r = chooseRoute([{ role: "user", content: "A solid sphere of mass 2 kg and radius 0.5 m rolls without slipping down a 30 degree incline of length 4.5 m. Using the moment of inertia, find its speed at the bottom." }], { mode: "simple" })!;
    expect(r.primary.model).toBe("sarvam-105b");
    expect(r.primary.extra).toMatchObject({ reasoning_effort: "low" });
    expect(r.fallback?.model).toBe("sarvam-105b-conversations");
  });
});

describe("photo routing", () => {
  const saved = { ...process.env };
  beforeEach(() => {
    for (const k of KEYS) delete process.env[k];
    process.env.SARVAM_API_KEY = "test";
  });
  afterEach(() => {
    process.env = { ...saved };
  });
  it("sends photos to Sarvam's hosted vision model on the same key", () => {
    const r = chooseRoute([{ role: "user", content: "Solve this", image: "data:image/jpeg;base64,AAAA" }])!;
    expect(r.primary.id).toBe("sarvam-vision");
    expect(r.primary.model).toBe("glm5.3-flash");
    expect(r.primary.url).toContain("/v2/chat/completions");
    expect(r.imagesDropped).toBe(false);
  });
  it("reports vision as available when only a Sarvam key is set", () => {
    expect(getProviderConfig().vision).toBe(true);
  });
});

describe("REASONING_VISION_MODEL (photo questions with a text-only chat model)", () => {
  it("routes images to the vision model on the same endpoint and reports vision", async () => {
    const { chooseRoute, getProviderConfig } = await import("./llm");
    const keep = { ...process.env };
    Object.assign(process.env, { AI_PROVIDER: "free", REASONING_API_BASE: "https://api.groq.com/openai/v1", REASONING_API_KEY: "k", REASONING_MODEL: "openai/gpt-oss-120b", REASONING_VISION_MODEL: "qwen/qwen3.8-27b" });
    delete process.env.REASONING_VISION;
    delete process.env.SARVAM_API_KEY;
    try {
      expect(getProviderConfig().vision).toBe(true);
      const photo = chooseRoute([{ role: "user", content: "solve this", image: "data:image/png;base64,AAAA" }]);
      expect(photo?.primary.model).toBe("qwen/qwen3.8-27b");
      expect(photo?.imagesDropped).toBe(false);
      expect(chooseRoute([{ role: "user", content: "hi" }])?.primary.model).toBe("openai/gpt-oss-120b");
    } finally {
      process.env = keep;
    }
  });
});
