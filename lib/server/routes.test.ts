// No-key path for the API routes, and request validation.
import { beforeEach, describe, expect, it } from "vitest";
import { GET as config } from "@/app/api/config/route";
import { POST as chat } from "@/app/api/chat/route";
import { POST as tts } from "@/app/api/tts/route";
import { POST as stt } from "@/app/api/stt/route";
import { LIMITS, parseChatRequest, rateLimit, resetRateLimits } from "./http";

beforeEach(() => {
  for (const k of ["SARVAM_API_KEY", "REASONING_API_BASE", "REASONING_API_KEY", "REASONING_MODEL"]) delete process.env[k];
  resetRateLimits();
});

const post = (body: unknown) => new Request("http://x/api", { method: "POST", body: JSON.stringify(body), headers: { "content-type": "application/json" } });

describe("routes without keys", () => {
  it("/api/config reports everything false", async () => {
    expect(await config().json()).toEqual({ serverLLM: false, serverSTT: false, serverTTS: false, vision: false });
  });
  it("/api/chat returns 503 no_server_llm", async () => {
    const res = await chat(post({ language: "en-IN", messages: [{ role: "user", content: "hi" }] }));
    expect(res.status).toBe(503);
    expect(await res.json()).toEqual({ error: "no_server_llm" });
  });
  it("/api/tts and /api/stt return 503", async () => {
    expect((await tts(post({ text: "hi", language: "en-IN" }))).status).toBe(503);
    expect((await stt(new Request("http://x/api/stt", { method: "POST", body: new FormData() }))).status).toBe(503);
  });
});

describe("parseChatRequest limits", () => {
  const ok = { language: "hi-IN", messages: [{ role: "user", content: "hi" }] };
  it("accepts a valid request", () => {
    expect(parseChatRequest(ok)).toMatchObject({ language: "hi-IN" });
  });
  it("rejects bad input", () => {
    expect(parseChatRequest({ ...ok, language: "fr-FR" })).toBe("invalid_language");
    expect(parseChatRequest({ ...ok, messages: Array(LIMITS.maxMessages + 1).fill(ok.messages[0]) })).toBe("too_many_messages");
    expect(parseChatRequest({ ...ok, messages: [{ role: "user", content: "x".repeat(LIMITS.maxMessageChars + 1) }] })).toBe("message_too_long");
    expect(parseChatRequest({ ...ok, messages: [{ role: "system", content: "x" }] })).toBe("invalid_message");
    expect(parseChatRequest({ ...ok, messages: [{ role: "user", content: "x", image: "http://evil/img.png" }] })).toBe("invalid_image");
    const big = "data:image/jpeg;base64," + "A".repeat(Math.ceil((LIMITS.maxImageBytes * 4) / 3) + 8);
    expect(parseChatRequest({ ...ok, messages: [{ role: "user", content: "x", image: big }] })).toBe("image_too_large");
  });
  it("keeps only the latest image", () => {
    const img = "data:image/png;base64,AAAA";
    const r = parseChatRequest({
      language: "en-IN",
      messages: [
        { role: "user", content: "a", image: img },
        { role: "assistant", content: "b" },
        { role: "user", content: "c", image: img },
      ],
    });
    expect(typeof r === "object" && r.messages.map((m) => !!m.image)).toEqual([false, false, true]);
  });
});

describe("rateLimit", () => {
  it("allows a burst then blocks", () => {
    const results = Array.from({ length: 5 }, () => rateLimit("t:1", 3, 3));
    expect(results).toEqual([true, true, true, false, false]);
  });
});
