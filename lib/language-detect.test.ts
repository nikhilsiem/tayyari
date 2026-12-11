import { describe, expect, it } from "vitest";
import { detectLanguage, looksLikeHinglish, scriptLanguage } from "./language-detect";

describe("scriptLanguage", () => {
  it("recognises each script", () => {
    expect(scriptLanguage("न्यूटन का दूसरा नियम क्या है?")).toBe("hi-IN");
    expect(scriptLanguage("বলের একক কী?")).toBe("bn-IN");
    expect(scriptLanguage("விசையின் அலகு என்ன?")).toBe("ta-IN");
    expect(scriptLanguage("బలం యూనిట్ ఏమిటి?")).toBe("te-IN");
    expect(scriptLanguage("ಬಲದ ಏಕಮಾನ ಯಾವುದು?")).toBe("kn-IN");
  });
  it("returns null for English and empty text", () => {
    expect(scriptLanguage("What is Newton's second law?")).toBeNull();
    expect(scriptLanguage("")).toBeNull();
    expect(scriptLanguage("12 + 5 = 17")).toBeNull();
  });
  it("tolerates English terms inside an Indic sentence", () => {
    expect(scriptLanguage("velocity क्या होती है")).toBe("hi-IN");
  });
  it("an English sentence with one Indic word stays English", () => {
    expect(scriptLanguage("Please explain what the word नमस्ते means in this long sentence about physics")).toBeNull();
  });
});

describe("detectLanguage", () => {
  it("overrides the picker by script", () => {
    expect(detectLanguage("बल क्या है?", "en-IN")).toBe("hi-IN");
    expect(detectLanguage("বলের একক কী?", "en-IN")).toBe("bn-IN");
    expect(detectLanguage("விசை என்றால் என்ன?", "en-IN")).toBe("ta-IN");
    expect(detectLanguage("বল কী?", "hi-IN")).toBe("bn-IN");
  });
  it("Devanagari is Marathi only when the picker or recogniser says so", () => {
    expect(detectLanguage("बल म्हणजे काय?", "mr-IN")).toBe("mr-IN");
    expect(detectLanguage("बल म्हणजे काय?", "en-IN", "mr-IN")).toBe("mr-IN");
    expect(detectLanguage("बल क्या है?", "en-IN")).toBe("hi-IN");
    expect(detectLanguage("बल क्या है?", "ta-IN")).toBe("hi-IN");
  });
  it("keeps the picker for English text", () => {
    expect(detectLanguage("What is force?", "en-IN")).toBe("en-IN");
    expect(detectLanguage("What is force?", "ta-IN")).toBe("ta-IN");
    expect(detectLanguage("", "bn-IN")).toBe("bn-IN");
  });
  it("Hinglish in Roman letters is answered as Hindi", () => {
    expect(looksLikeHinglish("Newton ka doosra niyam kya hai")).toBe(true);
    expect(looksLikeHinglish("What is the second law")).toBe(false);
    expect(detectLanguage("mujhe force samjhao please", "en-IN")).toBe("hi-IN");
    expect(detectLanguage("What is the second law", "en-IN")).toBe("en-IN");
  });
  it("uses the recogniser code when it romanised another Indic language", () => {
    expect(detectLanguage("Bol er ekok ki", "en-IN", "bn-IN")).toBe("bn-IN");
    expect(detectLanguage("hello", "en-IN", "en-IN")).toBe("en-IN");
    expect(detectLanguage("hello", "ta-IN", "bn-IN")).toBe("ta-IN");
  });

  it("English heard by the recogniser is answered in English, whatever the picker; Hinglish stays Hindi", () => {
    expect(detectLanguage("what is the second law of motion", "hi-IN", "en-IN")).toBe("en-IN");
    expect(detectLanguage("what is the second law of motion", "ta-IN", "en-IN")).toBe("en-IN");
    expect(detectLanguage("force ka matlab kya hai", "hi-IN", "en-IN")).toBe("hi-IN");
    expect(detectLanguage("what is force", "hi-IN")).toBe("hi-IN"); // typed text: no recogniser, picker stays
  });
});
