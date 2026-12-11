import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { hasArabicScript, scriptFits, sttVerdict } from "../stt-language";
import { freeTranscribe } from "./stt-free";

const KEYS = ["GNANI_API_KEY", "REASONING_API_BASE", "REASONING_API_KEY", "GROQ_STT_BASE", "GROQ_STT_KEY", "STT_PROVIDER", "STT_FALLBACK_MS"];
const saved: Record<string, string | undefined> = {};
beforeEach(() => {
  for (const k of KEYS) (saved[k] = process.env[k]), delete process.env[k];
});
afterEach(() => {
  vi.unstubAllGlobals();
  for (const k of KEYS) (saved[k] === undefined ? delete process.env[k] : (process.env[k] = saved[k]));
});

const URDU = "نیوٹن کا دوسرا قانون کیا ہے";
const HINDI = "न्यूटन का दूसरा नियम क्या है";

describe("sttVerdict", () => {
  it("keeps the app's languages, Whisper names, codes and Gnani codes alike", () => {
    expect(sttVerdict("hindi", HINDI)).toEqual({ language: "hi-IN", retry: null });
    expect(sttVerdict("English", "what is force")).toEqual({ language: "en-IN", retry: null });
    expect(sttVerdict("ta", "விசை என்ன")).toEqual({ language: "ta-IN", retry: null });
    expect(sttVerdict("bn-IN", "বল কী")).toEqual({ language: "bn-IN", retry: null });
    expect(sttVerdict("nepali", HINDI)).toEqual({ language: "hi-IN", retry: null });
  });
  it("Urdu, by name or by script, is Hindi transcribed again", () => {
    expect(sttVerdict("urdu", URDU)).toEqual({ language: "hi-IN", retry: "hi-IN" });
    expect(sttVerdict("ur-IN", "x")).toEqual({ language: "hi-IN", retry: "hi-IN" });
    expect(sttVerdict("hindi", URDU)).toEqual({ language: "hi-IN", retry: "hi-IN" });
    expect(sttVerdict(undefined, URDU)).toEqual({ language: "hi-IN", retry: "hi-IN" });
  });
  it("a language the app does not speak falls back to English", () => {
    expect(sttVerdict("gujarati", "બળ શું છે")).toEqual({ language: "en-IN", retry: "en-IN" });
    expect(sttVerdict("pa-IN", "ਬਲ ਕੀ ਹੈ")).toEqual({ language: "en-IN", retry: "en-IN" });
    expect(sttVerdict("french", "qu'est-ce que la force")).toEqual({ language: "en-IN", retry: "en-IN" });
  });
  it("no detected language and no Arabic script: keep the text", () => {
    expect(sttVerdict(null, "what is force")).toEqual({ language: "en-IN", retry: null });
    expect(hasArabicScript(HINDI)).toBe(false);
    expect(hasArabicScript(URDU)).toBe(true);
  });
});

const groq = () => {
  process.env.REASONING_API_BASE = "https://api.groq.com/openai/v1";
  process.env.REASONING_API_KEY = "k";
  process.env.STT_PROVIDER = "auto";
};
const blob = () => new Blob(["RIFF"]);

describe("free-mode speech: the language spoken, Hindi never in Urdu script, English as the fallback", () => {
  it("Whisper never forces the picker: Tamil with the Hindi picker stays Tamil, in one call", async () => {
    groq();
    const f = vi.fn(async (_u: string, init: RequestInit) => {
      expect((init.body as FormData).get("language")).toBeNull();
      return Response.json({ text: "விசை என்ன", language: "tamil" });
    });
    vi.stubGlobal("fetch", f);
    expect(await freeTranscribe(blob(), "hi-IN", "s.wav")).toEqual({ text: "விசை என்ன", language: "ta-IN" });
    expect(f).toHaveBeenCalledTimes(1);
    expect((f.mock.calls[0][1].body as FormData).get("response_format")).toBe("verbose_json");
  });
  it("Whisper: Hindi heard as Urdu is transcribed again with Hindi forced", async () => {
    groq();
    const f = vi.fn(async (_u: string, init: RequestInit) =>
      Response.json((init.body as FormData).get("language") === "hi" ? { text: HINDI } : { text: URDU, language: "urdu" }),
    );
    vi.stubGlobal("fetch", f);
    expect(await freeTranscribe(blob(), "en-IN", "s.wav")).toEqual({ text: HINDI, language: "hi-IN" });
    expect(f).toHaveBeenCalledTimes(2);
  });
  it("Whisper hears Gujarati, Gnani agrees: English", async () => {
    groq();
    process.env.GNANI_API_KEY = "g";
    const f = vi.fn(async (u: string, init: RequestInit) => {
      if (u.includes("vachana")) return Response.json({ transcript: "બળ શું છે", detected_language_code: "gu-IN" });
      return Response.json(u.includes("/translations") ? { text: "what is force" } : { text: "બળ શું છે", language: "gujarati" });
    });
    vi.stubGlobal("fetch", f);
    expect(await freeTranscribe(blob(), "en-IN", "s.wav")).toEqual({ text: "what is force", language: "en-IN", fallback: true });
  });
  it("Whisper hears Punjabi, Gnani hears Hindi: Gnani's Hindi wins", async () => {
    groq();
    process.env.GNANI_API_KEY = "g";
    vi.stubGlobal("fetch", vi.fn(async (u: string) =>
      u.includes("vachana") ? Response.json({ transcript: HINDI, detected_language_code: "hi-IN" }) : Response.json({ text: "ਬਲ", language: "punjabi" }),
    ));
    expect(await freeTranscribe(blob(), "hi-IN", "s.wav")).toEqual({ text: HINDI, language: "hi-IN" });
  });
  it("Gnani path: Urdu script again as Hindi; Gujarati falls back to English (Whisper agrees it is not ours)", async () => {
    groq();
    process.env.GNANI_API_KEY = "g";
    const f = vi.fn(async (u: string, init: RequestInit) => {
      const form = init.body as FormData;
      if (!u.includes("vachana")) return Response.json(u.includes("/translations") ? { text: "what is force" } : { text: "બળ", language: "gujarati" });
      const code = String(form.get("language_code"));
      if (code.startsWith("hi-IN")) return Response.json({ transcript: HINDI, detected_language_code: "hi-IN" });
      if (code === "bn-IN") return Response.json({ transcript: URDU, detected_language_code: "hi-IN" });
      return Response.json({ transcript: "બળ", detected_language_code: "gu-IN" });
    });
    vi.stubGlobal("fetch", f);
    expect(await freeTranscribe(blob(), "bn-IN", "s.wav")).toEqual({ text: HINDI, language: "hi-IN" });
    expect(await freeTranscribe(blob(), "ta-IN", "s.wav")).toEqual({ text: "what is force", language: "en-IN", fallback: true });
  });
  it("Gnani only (no Whisper): Gujarati falls back to Gnani with an English hint; no detected code keeps the hint", async () => {
    process.env.GNANI_API_KEY = "g";
    const f = vi.fn(async (_u: string, init: RequestInit) =>
      Response.json((init.body as FormData).get("language_code") === "en-IN" ? { transcript: "what is force", detected_language_code: "en-IN" } : { transcript: "બળ", detected_language_code: "gu-IN" }),
    );
    vi.stubGlobal("fetch", f);
    expect(await freeTranscribe(blob(), "ta-IN", "s.wav")).toEqual({ text: "what is force", language: "en-IN", fallback: true });
    const last = f.mock.calls.at(-1)![1].body as FormData;
    expect([last.get("language_code"), last.get("format")]).toEqual(["en-IN", "transcribe"]);
    vi.stubGlobal("fetch", vi.fn(async () => Response.json({ transcript: "விசை என்ன" })));
    expect(await freeTranscribe(blob(), "ta-IN", "s.wav")).toEqual({ text: "விசை என்ன", language: "ta-IN" });
    expect(await freeTranscribe(blob(), "en-IN", "s.wav")).toMatchObject({ language: "en-IN" });
  });
  it("Gnani hears Gujarati, Whisper hears Hindi: Whisper's Hindi wins; an empty second opinion does not", async () => {
    groq();
    process.env.GNANI_API_KEY = "g";
    let whisper: object = { text: HINDI, language: "hindi" };
    vi.stubGlobal("fetch", vi.fn(async (u: string, init: RequestInit) => {
      if (u.includes("vachana")) return Response.json({ transcript: "બળ", detected_language_code: "gu-IN" });
      return Response.json(u.includes("/translations") ? { text: "what is force" } : whisper);
    }));
    expect(await freeTranscribe(blob(), "ta-IN", "s.wav")).toEqual({ text: HINDI, language: "hi-IN" });
    whisper = { text: "", language: "hindi" };
    expect(await freeTranscribe(blob(), "ta-IN", "s.wav")).toEqual({ text: "what is force", language: "en-IN", fallback: true });
  });
  it("Whisper hears Gujarati and Gnani returns nothing: English, not an empty transcript", async () => {
    groq();
    process.env.GNANI_API_KEY = "g";
    vi.stubGlobal("fetch", vi.fn(async (u: string, init: RequestInit) => {
      if (u.includes("vachana")) return Response.json({ transcript: "", detected_language_code: "hi-IN" });
      return Response.json(u.includes("/translations") ? { text: "what is force" } : { text: "બળ", language: "gujarati" });
    }));
    expect(await freeTranscribe(blob(), "en-IN", "s.wav")).toEqual({ text: "what is force", language: "en-IN", fallback: true });
  });
  it("a Whisper error falls back to Gnani, but a cancelled request stops", async () => {
    groq();
    process.env.GNANI_API_KEY = "g";
    const f = vi.fn(async (u: string) => (u.includes("vachana") ? Response.json({ transcript: HINDI, detected_language_code: "hi-IN" }) : new Response("busy", { status: 500 })));
    vi.stubGlobal("fetch", f);
    expect(await freeTranscribe(blob(), "hi-IN", "s.wav")).toEqual({ text: HINDI, language: "hi-IN" });
    const ctl = new AbortController();
    ctl.abort();
    f.mockClear();
    await expect(freeTranscribe(blob(), "hi-IN", "s.wav", ctl.signal)).rejects.toBeTruthy();
    expect(f.mock.calls.some((c) => String(c[0]).includes("vachana"))).toBe(false);
  });
  it("Whisper writes Hindi in Urdu script: Gnani with a Hindi hint gives Devanagari (Whisper keeps Urdu even when forced)", async () => {
    groq();
    process.env.GNANI_API_KEY = "g";
    const f = vi.fn(async (u: string, init: RequestInit) => {
      if (u.includes("vachana")) {
        expect((init.body as FormData).get("language_code")).toBe("hi-IN,en-IN");
        return Response.json({ transcript: HINDI, detected_language_code: "hi-IN" });
      }
      return Response.json({ text: URDU, language: "urdu" });
    });
    vi.stubGlobal("fetch", f);
    expect(await freeTranscribe(blob(), "en-IN", "s.wav")).toEqual({ text: HINDI, language: "hi-IN" });
    expect(f).toHaveBeenCalledTimes(2);
  });
  it("Urdu script everywhere: Gnani gives Urdu or nothing, so Whisper with Hindi forced; if that is Urdu too, never Urdu script: English, or empty text", async () => {
    groq();
    process.env.GNANI_API_KEY = "g";
    let gnani = URDU;
    let forced = HINDI;
    const f = vi.fn(async (u: string, init: RequestInit) => {
      if (u.includes("vachana")) return Response.json({ transcript: gnani, detected_language_code: "hi-IN" });
      return Response.json((init.body as FormData).get("language") === "hi" ? { text: forced } : { text: URDU, language: "urdu" });
    });
    vi.stubGlobal("fetch", f);
    expect(await freeTranscribe(blob(), "en-IN", "s.wav")).toEqual({ text: HINDI, language: "hi-IN" });
    gnani = "";
    expect(await freeTranscribe(blob(), "en-IN", "s.wav")).toEqual({ text: HINDI, language: "hi-IN" });
    forced = URDU;
    expect(await freeTranscribe(blob(), "en-IN", "s.wav")).toEqual({ text: "", language: "en-IN" });
    forced = "";
    expect(await freeTranscribe(blob(), "en-IN", "s.wav")).toEqual({ text: "", language: "en-IN" });
  });
  it("silence costs one call; the second opinion listens for every Indian language", async () => {
    groq();
    process.env.GNANI_API_KEY = "g";
    let f = vi.fn(async () => Response.json({ text: "", language: "gujarati" }));
    vi.stubGlobal("fetch", f);
    expect(await freeTranscribe(blob(), "en-IN", "s.wav")).toEqual({ text: "", language: "en-IN" });
    expect(f).toHaveBeenCalledTimes(1);
    f = vi.fn(async (u: string) => (u.includes("vachana") ? Response.json({ transcript: HINDI, detected_language_code: "hi-IN" }) : Response.json({ text: "ਬਲ", language: "punjabi" })));
    vi.stubGlobal("fetch", f);
    await freeTranscribe(blob(), "en-IN", "s.wav");
    const calls = f.mock.calls as unknown as [string, RequestInit][];
    const gn = calls.find((c) => c[0].includes("vachana"))!;
    expect((gn[1].body as FormData).get("language_code")).toBe("indic-auto");
  });
  it("Gnani hears Gujarati and Whisper is down: Gnani with an English hint", async () => {
    groq();
    process.env.GNANI_API_KEY = "g";
    vi.stubGlobal("fetch", vi.fn(async (u: string, init: RequestInit) => {
      if (!u.includes("vachana")) return new Response("down", { status: 500 });
      return Response.json((init.body as FormData).get("language_code") === "en-IN" ? { transcript: "what is force", detected_language_code: "en-IN" } : { transcript: "બળ", detected_language_code: "gu-IN" });
    }));
    expect(await freeTranscribe(blob(), "ta-IN", "s.wav")).toEqual({ text: "what is force", language: "en-IN", fallback: true });
  });
});

const GU_DEV = "तमे प्रवाह मां थी बाहर आओ पछी 75 रूप सामानी रिते हो इतना करता वधारे मुश्किल न थी।";

describe("judge round 1: Gujarati in Hindi letters, Tamil via Gnani, one deadline", () => {
  it("Gujarati both recognisers call Hindi: English", async () => {
    groq();
    process.env.GNANI_API_KEY = "g";
    vi.stubGlobal("fetch", vi.fn(async (u: string, init: RequestInit) => {
      if (u.includes("vachana")) return Response.json({ transcript: GU_DEV, detected_language_code: "hi-IN" });
      return Response.json(u.includes("/translations") ? { text: "after you come out of the flow" } : { text: GU_DEV, language: "hindi" });
    }));
    expect(await freeTranscribe(blob(), "en-IN", "s.wav")).toEqual({ text: "after you come out of the flow", language: "en-IN", fallback: true });
    expect(await freeTranscribe(blob(), "ta-IN", "s.wav")).toEqual({ text: "after you come out of the flow", language: "en-IN", fallback: true });
  });
  it("Whisper hears Tamil: Gnani transcribes it with a Tamil hint; if Gnani fails, Whisper's text stands", async () => {
    groq();
    process.env.GNANI_API_KEY = "g";
    let up = true;
    const f = vi.fn(async (u: string, init: RequestInit) => {
      if (!u.includes("vachana")) return Response.json({ text: "இந்த விதிகள் ανைத்தும்", language: "tamil" });
      if (!up) return new Response("down", { status: 500 });
      expect((init.body as FormData).get("language_code")).toBe("ta-IN");
      return Response.json({ transcript: "இந்த விதிகள் அனைத்தும்", detected_language_code: "ta-IN" });
    });
    vi.stubGlobal("fetch", f);
    expect(await freeTranscribe(blob(), "hi-IN", "s.wav")).toEqual({ text: "இந்த விதிகள் அனைத்தும்", language: "ta-IN" });
    up = false;
    expect(await freeTranscribe(blob(), "hi-IN", "s.wav")).toEqual({ text: "இந்த விதிகள் ανைத்தும்", language: "ta-IN" });
  });
  it("Hindi and English from Whisper cost one call even with Gnani configured", async () => {
    groq();
    process.env.GNANI_API_KEY = "g";
    const f = vi.fn(async () => Response.json({ text: HINDI, language: "hindi" }));
    vi.stubGlobal("fetch", f);
    expect(await freeTranscribe(blob(), "en-IN", "s.wav")).toEqual({ text: HINDI, language: "hi-IN" });
    expect(f).toHaveBeenCalledTimes(1);
  });
  it("the steps after the first share one deadline, and Urdu script is never returned", async () => {
    groq();
    process.env.GNANI_API_KEY = "g";
    process.env.STT_FALLBACK_MS = "50";
    vi.stubGlobal("fetch", vi.fn((u: string, init: RequestInit) => {
      if (!u.includes("vachana")) return Promise.resolve(Response.json({ text: URDU, language: "urdu" }));
      return new Promise((_r, rej) => init.signal?.addEventListener("abort", () => rej(new Error("aborted"))));
    }));
    const t0 = Date.now();
    expect(await freeTranscribe(blob(), "en-IN", "s.wav")).toEqual({ text: "", language: "en-IN" });
    expect(Date.now() - t0).toBeLessThan(2000);
  });
  it.each([["telugu", "te-IN"], ["kannada", "kn-IN"], ["bengali", "bn-IN"], ["marathi", "mr-IN"], ["tamil", "ta-IN"]])("Whisper hears %s: Gnani with that hint", async (name, code) => {
    groq();
    process.env.GNANI_API_KEY = "g";
    vi.stubGlobal("fetch", vi.fn(async (u: string, init: RequestInit) =>
      u.includes("vachana") ? Response.json({ transcript: "gnani " + (init.body as FormData).get("language_code"), detected_language_code: code }) : Response.json({ text: "whisper", language: name }),
    ));
    expect(await freeTranscribe(blob(), "en-IN", "s.wav")).toEqual({ text: "gnani " + code, language: code });
  });
  it("Gnani hears Gujarati and every fallback fails: empty text, never Gujarati script marked English", async () => {
    groq();
    process.env.GNANI_API_KEY = "g";
    vi.stubGlobal("fetch", vi.fn(async (u: string, init: RequestInit) => {
      if (!u.includes("vachana")) return new Response("down", { status: 500 });
      return (init.body as FormData).get("language_code") === "en-IN" ? new Response("down", { status: 500 }) : Response.json({ transcript: "બળ", detected_language_code: "gu-IN" });
    }));
    expect(await freeTranscribe(blob(), "ta-IN", "s.wav")).toEqual({ text: "", language: "en-IN" });
  });
});

const GURMUKHI = "ਉਪ ਸਭਿਆਚਾਰ ਦੇ ਮੈਂਬਰ";
describe("judge round 2: the script must match the language", () => {
  it("scriptFits: own script or Latin; a stray letter is fine, another script is not", () => {
    expect(scriptFits("what is force", "en-IN")).toBe(true);
    expect(scriptFits(GURMUKHI, "en-IN")).toBe(false);
    expect(scriptFits(GURMUKHI, "hi-IN")).toBe(false);
    expect(scriptFits("બળ શું છે", "en-IN")).toBe(false);
    expect(scriptFits(HINDI + " force", "hi-IN")).toBe(true);
    expect(scriptFits("இந்த விதிகள் ανைத்தும்", "ta-IN")).toBe(true);
    expect(scriptFits(URDU, "hi-IN")).toBe(false);
    expect(scriptFits("", "ta-IN")).toBe(true);
  });
  it("Gnani gives Gurmukhi with no detected code on an English hint: asked again in English, never Gurmukhi", async () => {
    groq();
    process.env.GNANI_API_KEY = "g";
    vi.stubGlobal("fetch", vi.fn(async (u: string, init: RequestInit) => {
      const f = init.body as FormData;
      if (u.includes("vachana")) return Response.json(f.get("language_code") === "en-IN" ? { transcript: "members of the culture" } : { transcript: GURMUKHI });
      return Response.json(f.get("language") === "en" ? { text: GURMUKHI } : { text: GURMUKHI, language: "punjabi" });
    }));
    expect(await freeTranscribe(blob(), "en-IN", "s.wav")).toEqual({ text: "members of the culture", language: "en-IN", fallback: true });
    expect(await freeTranscribe(blob(), "ta-IN", "s.wav")).toEqual({ text: "members of the culture", language: "en-IN", fallback: true });
  });
  it("Gurmukhi from every recogniser: empty text, so the student is asked again", async () => {
    groq();
    process.env.GNANI_API_KEY = "g";
    vi.stubGlobal("fetch", vi.fn(async (u: string) =>
      u.includes("vachana") ? Response.json({ transcript: GURMUKHI }) : Response.json({ text: GURMUKHI, language: "punjabi" }),
    ));
    expect(await freeTranscribe(blob(), "hi-IN", "s.wav")).toEqual({ text: "", language: "en-IN" });
  });
  it("Hindi with the Tamil picker: Gnani's Latin-mixed Hindi is replaced by Whisper's Devanagari", async () => {
    groq();
    process.env.GNANI_API_KEY = "g";
    vi.stubGlobal("fetch", vi.fn(async (u: string) =>
      u.includes("vachana") ? Response.json({ transcript: "Ocean Lords गंध के द्वारा", detected_language_code: "hi-IN" }) : Response.json({ text: "महासागर गंध के द्वारा", language: "hindi" }),
    ));
    expect(await freeTranscribe(blob(), "ta-IN", "s.wav")).toEqual({ text: "महासागर गंध के द्वारा", language: "hi-IN" });
  });
  // A fake of both recognisers: Gnani answers by hint (code -> transcript), Whisper by forced language ("" = detect).
  const fake = (gnani: Record<string, { transcript: string; detected_language_code?: string }>, whisper: Record<string, { text: string; language?: string }>) => {
    const calls: string[] = [];
    vi.stubGlobal("fetch", vi.fn(async (u: string, init: RequestInit) => {
      const f = init.body as FormData;
      if (u.includes("vachana")) {
        const code = String(f.get("language_code"));
        calls.push("gnani:" + code);
        return Response.json(gnani[code] ?? gnani["*"] ?? { transcript: "" });
      }
      const lang = u.includes("/translations") ? "translate" : String(f.get("language") ?? "");
      calls.push("whisper:" + lang);
      return Response.json(whisper[lang] ?? { text: "" });
    }));
    return calls;
  };
  it("Hindi with the Tamil picker goes to Whisper only when Gnani's Hindi has Latin words and Whisper hears plain Hindi", async () => {
    groq();
    process.env.GNANI_API_KEY = "g";
    let calls = fake({ "*": { transcript: "விசை என்ன", detected_language_code: "ta-IN" } }, { "": { text: HINDI, language: "hindi" } });
    expect(await freeTranscribe(blob(), "ta-IN", "s.wav")).toEqual({ text: "விசை என்ன", language: "ta-IN" });
    expect(calls).toEqual(["gnani:ta-IN"]);
    calls = fake({ "*": { transcript: HINDI, detected_language_code: "hi-IN" } }, { "": { text: "महासागर", language: "hindi" } });
    expect(await freeTranscribe(blob(), "ta-IN", "s.wav")).toEqual({ text: HINDI, language: "hi-IN" });
    expect(calls).toEqual(["gnani:ta-IN"]);
    calls = fake({ "*": { transcript: "what is force", detected_language_code: "en-IN" } }, { "": { text: HINDI, language: "hindi" } });
    expect(await freeTranscribe(blob(), "ta-IN", "s.wav")).toEqual({ text: "what is force", language: "en-IN" });
    expect(calls).toEqual(["gnani:ta-IN"]);
    for (const w of [{ text: URDU, language: "urdu" }, { text: "" }, { text: "", language: "hindi" }, { text: "விசை", language: "tamil" }]) {
      fake({ "*": { transcript: "Ocean Lords गंध", detected_language_code: "hi-IN" } }, { "": w });
      expect(await freeTranscribe(blob(), "ta-IN", "s.wav")).toEqual({ text: "Ocean Lords गंध", language: "hi-IN" });
    }
    delete process.env.REASONING_API_BASE;
    calls = fake({ "*": { transcript: "Ocean Lords गंध", detected_language_code: "hi-IN" } }, {});
    expect(await freeTranscribe(blob(), "ta-IN", "s.wav")).toEqual({ text: "Ocean Lords गंध", language: "hi-IN" });
    expect(calls).toEqual(["gnani:ta-IN"]);
  });
  it("Hindi picker on Gnani alone: Latin words in Hindi are kept, no second call", async () => {
    process.env.GNANI_API_KEY = "g";
    process.env.STT_PROVIDER = "gnani";
    const calls = fake({ "*": { transcript: "force का मतलब", detected_language_code: "hi-IN" } }, {});
    expect(await freeTranscribe(blob(), "hi-IN", "s.wav")).toEqual({ text: "force का मतलब", language: "hi-IN" });
    expect(calls).toEqual(["gnani:hi-IN,en-IN"]);
  });
  it("the English try is Whisper's translation, then Gnani's English; Hindi letters from it are not English", async () => {
    groq();
    process.env.GNANI_API_KEY = "g";
    let calls = fake({ "*": { transcript: GURMUKHI } }, { "": { text: GURMUKHI, language: "punjabi" }, translate: { text: "members of the culture" } });
    expect(await freeTranscribe(blob(), "en-IN", "s.wav")).toEqual({ text: "members of the culture", language: "en-IN", fallback: true });
    expect(calls).toEqual(["whisper:", "gnani:indic-auto", "whisper:translate"]);
    calls = fake({ "*": { transcript: GURMUKHI }, "en-IN": { transcript: "the members" } }, { "": { text: GURMUKHI, language: "punjabi" }, translate: { text: HINDI } });
    expect(await freeTranscribe(blob(), "en-IN", "s.wav")).toEqual({ text: "the members", language: "en-IN", fallback: true });
    expect(calls).toEqual(["whisper:", "gnani:indic-auto", "whisper:translate", "gnani:en-IN"]);
  });
  it("Gnani alone hears Punjabi: Gnani's English, never Gurmukhi", async () => {
    process.env.GNANI_API_KEY = "g";
    const calls = fake({ "*": { transcript: GURMUKHI, detected_language_code: "pa-IN" }, "en-IN": { transcript: "the members" } }, {});
    expect(await freeTranscribe(blob(), "hi-IN", "s.wav")).toEqual({ text: "the members", language: "en-IN", fallback: true });
    expect(calls).toEqual(["gnani:hi-IN,en-IN", "gnani:en-IN"]);
  });
  it("Gnani hears Punjabi, Whisper's second opinion is Hindi: Whisper's Hindi", async () => {
    groq();
    process.env.GNANI_API_KEY = "g";
    fake({ "*": { transcript: GURMUKHI, detected_language_code: "pa-IN" } }, { "": { text: HINDI, language: "hindi" } });
    expect(await freeTranscribe(blob(), "ta-IN", "s.wav")).toEqual({ text: HINDI, language: "hi-IN" });
    fake({ "*": { transcript: GURMUKHI, detected_language_code: "pa-IN" } }, { "": { text: URDU, language: "urdu" }, translate: { text: "the members" } });
    expect(await freeTranscribe(blob(), "ta-IN", "s.wav")).toEqual({ text: "the members", language: "en-IN", fallback: true });
  });
  it("a language the app does not speak must come back as English, not romanised Gujarati or Punjabi", async () => {
    groq();
    process.env.GNANI_API_KEY = "g";
    const ROMAN = "tame pravahmathi bahar aavo pachi pachaatarvu e samanyarite hoy";
    const EN = "it is not difficult if you come out of the stream";
    let calls = fake({ "*": { transcript: ROMAN } }, { "": { text: "તમે પ્રવાહમાંથી બહાર આવો", language: "gujarati" }, translate: { text: EN } });
    expect(await freeTranscribe(blob(), "en-IN", "s.wav")).toEqual({ text: EN, language: "en-IN", fallback: true });
    expect(calls).toEqual(["whisper:", "gnani:indic-auto", "whisper:translate"]);
    // Whisper's translation romanises too: Gnani's English; romanised again: empty text.
    calls = fake({ "*": { transcript: ROMAN }, "en-IN": { transcript: EN } }, { "": { text: ROMAN, language: "gujarati" }, translate: { text: ROMAN } });
    expect(await freeTranscribe(blob(), "en-IN", "s.wav")).toEqual({ text: EN, language: "en-IN", fallback: true });
    fake({ "*": { transcript: ROMAN } }, { "": { text: ROMAN, language: "gujarati" }, translate: { text: ROMAN } });
    expect(await freeTranscribe(blob(), "en-IN", "s.wav")).toEqual({ text: "", language: "en-IN" });
    // Gnani heard one of ours on the second opinion: kept.
    fake({ "*": { transcript: HINDI, detected_language_code: "hi-IN" } }, { "": { text: "ਪੰਜਾਬੀ", language: "punjabi" } });
    expect(await freeTranscribe(blob(), "en-IN", "s.wav")).toEqual({ text: HINDI, language: "hi-IN" });
    // Gnani alone hears Punjabi; Whisper's second opinion is English: kept when it reads as English.
    fake({ "*": { transcript: GURMUKHI, detected_language_code: "pa-IN" } }, { "": { text: EN, language: "english" } });
    expect(await freeTranscribe(blob(), "ta-IN", "s.wav")).toEqual({ text: EN, language: "en-IN", fallback: true });
  });
  it("English typed by a student who picked English is never second-guessed for its words", async () => {
    groq();
    const calls = fake({}, { "": { text: "force ka matlab kya hota hai bataiye", language: "english" } });
    expect(await freeTranscribe(blob(), "en-IN", "s.wav")).toEqual({ text: "force ka matlab kya hota hai bataiye", language: "en-IN" });
    expect(calls).toEqual(["whisper:"]);
  });
  it("Gnani alone hears Punjabi and writes it romanised; Whisper's English may be romanised too: English or nothing", async () => {
    process.env.GNANI_API_KEY = "g";
    const ROMAN = "up sabhyachar de member aksar shali di ik khas ate";
    fake({ "*": { transcript: ROMAN, detected_language_code: "pa-IN" }, "en-IN": { transcript: "members of the culture often" } }, {});
    expect(await freeTranscribe(blob(), "ta-IN", "s.wav")).toEqual({ text: "members of the culture often", language: "en-IN", fallback: true });
    groq();
    fake({ "*": { transcript: GURMUKHI, detected_language_code: "pa-IN" }, "en-IN": { transcript: "members of the culture often" } }, { "": { text: ROMAN, language: "english" }, translate: { text: ROMAN } });
    expect(await freeTranscribe(blob(), "ta-IN", "s.wav")).toEqual({ text: "members of the culture often", language: "en-IN", fallback: true });
  });
  it("Whisper's translation to English comes first, and is taken when it reads as English", async () => {
    groq();
    process.env.GNANI_API_KEY = "g";
    const calls = fake({ "*": { transcript: GURMUKHI } }, { "": { text: GURMUKHI, language: "punjabi" }, translate: { text: "members of the culture often", language: "english" }, en: { text: "wrong one" } });
    expect(await freeTranscribe(blob(), "en-IN", "s.wav")).toEqual({ text: "members of the culture often", language: "en-IN", fallback: true });
    expect(calls).toEqual(["whisper:", "gnani:indic-auto", "whisper:translate"]);
  });
  it("Gnani alone hears a language not ours but writes English: that English, marked English", async () => {
    process.env.GNANI_API_KEY = "g";
    const calls = fake({ "*": { transcript: "members of the culture often", detected_language_code: "pa-IN" } }, {});
    expect(await freeTranscribe(blob(), "ta-IN", "s.wav")).toEqual({ text: "members of the culture often", language: "en-IN", fallback: true });
    expect(calls).toEqual(["gnani:ta-IN"]);
  });
});
