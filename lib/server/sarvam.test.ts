import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { chunkText, concatBytes, stripId3, synthesize, transcribe, TTS_MAX_CHARS } from "./sarvam";

beforeEach(() => {
  process.env.SARVAM_API_KEY = "sk-test";
});
afterEach(() => {
  delete process.env.SARVAM_API_KEY;
  vi.unstubAllGlobals();
});

describe("chunkText", () => {
  it("keeps short text whole and splits long text under the limit at sentence boundaries", () => {
    expect(chunkText("Hello there.")).toEqual(["Hello there."]);
    const sentence = "यह एक वाक्य है। ";
    const long = sentence.repeat(400);
    const chunks = chunkText(long, TTS_MAX_CHARS);
    expect(chunks.length).toBeGreaterThan(1);
    for (const c of chunks) {
      expect(c.length).toBeLessThanOrEqual(TTS_MAX_CHARS);
      expect(c.endsWith("।")).toBe(true);
    }
    expect(chunks.join(" ").replace(/\s+/g, "")).toBe(long.replace(/\s+/g, ""));
  });
  it("hard-splits giant words", () => {
    const chunks = chunkText("x".repeat(60), 25);
    expect(chunks.map((c) => c.length)).toEqual([25, 25, 10]);
  });
});

describe("TTS", () => {
  it("posts the bulbul:v3 request shape and concatenates MP3 chunks", async () => {
    const id3 = Uint8Array.from([0x49, 0x44, 0x33, 4, 0, 0, 0, 0, 0, 2, 0xaa, 0xbb, 0xff, 0xfb]);
    const fetchMock = vi.fn(async () => Response.json({ request_id: "r", audios: [Buffer.from(id3).toString("base64")] }));
    vi.stubGlobal("fetch", fetchMock);
    const text = "Pehla vakya. ".repeat(250); // > 2500 chars -> 2 requests
    const audio = await synthesize(text, "hi-IN");
    expect(fetchMock).toHaveBeenCalledTimes(2);
    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("https://api.sarvam.ai/text-to-speech");
    expect((init.headers as Record<string, string>)["api-subscription-key"]).toBe("sk-test");
    const body = JSON.parse(init.body as string);
    expect(body).toMatchObject({ language_code: "hi-IN", model: "bulbul:v3", speaker: "simran", pace: 1.15, output_audio_codec: "mp3", speech_sample_rate: 24000 });
    expect(body.text.length).toBeLessThanOrEqual(2500);
    // First chunk keeps its ID3 tag, the second has it stripped.
    expect(Array.from(audio)).toEqual([...id3, 0xff, 0xfb]);
  });
  it("throws on upstream errors", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response("bad", { status: 429 })));
    await expect(synthesize("hi", "en-IN")).rejects.toMatchObject({ status: 429 });
  });
  it("concatBytes / stripId3 helpers", () => {
    expect(Array.from(concatBytes([Uint8Array.of(1), Uint8Array.of(2, 3)]))).toEqual([1, 2, 3]);
    expect(Array.from(stripId3(Uint8Array.of(0xff, 0xfb, 1)))).toEqual([0xff, 0xfb, 1]);
  });
});

describe("STT", () => {
  it("posts multipart file/model/mode/language_code and maps transcript -> text", async () => {
    const fetchMock = vi.fn(async () => Response.json({ request_id: "r", transcript: " newton ka doosra niyam ", language_code: "hi-IN" }));
    vi.stubGlobal("fetch", fetchMock);
    const out = await transcribe(new Blob([new Uint8Array(2000)], { type: "audio/webm" }), "speech.webm", "hi-IN");
    expect(out).toEqual({ text: "newton ka doosra niyam", language: "hi-IN" });
    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("https://api.sarvam.ai/speech-to-text");
    expect((init.headers as Record<string, string>)["api-subscription-key"]).toBe("sk-test");
    const form = init.body as FormData;
    expect(form.get("model")).toBe("saaras:v3");
    expect(form.get("mode")).toBe("codemix");
    expect(form.get("language_code")).toBe("hi-IN");
    expect((form.get("file") as File).name).toBe("speech.webm");
  });
  it("uses transcribe mode for other languages", async () => {
    const fetchMock = vi.fn(async () => Response.json({ transcript: "x" }));
    vi.stubGlobal("fetch", fetchMock);
    await transcribe(new Blob(["a"]), "a.webm", "ta-IN");
    expect(((fetchMock.mock.calls[0] as unknown as [string, RequestInit])[1].body as FormData).get("mode")).toBe("transcribe");
  });
});
