import { describe, expect, it } from "vitest";
import { NOTES_MARKER } from "../types";
import { createSentenceSplitter, createVoiceReplyParser, findBoundary, historyToMessages } from "./voice-text";

const feed = (text: string, step = 3, opts = {}) => {
  const s = createSentenceSplitter(opts);
  const out: string[] = [];
  for (let i = 0; i < text.length; i += step) out.push(...s.push(text.slice(i, i + step)));
  out.push(...s.flush());
  return out;
};

describe("sentence splitter", () => {
  it("splits on . ? ! । and newlines, streaming char by char", () => {
    const text = "Newton ka doosra niyam kehta hai ki force mass into acceleration hota hai. Samjhe? Ab ek sawaal karte hain!\nYeh बल है। Aur kuch?";
    expect(feed(text, 1)).toEqual([
      "Newton ka doosra niyam kehta hai ki force mass into acceleration hota hai.",
      "Samjhe? Ab ek sawaal karte hain!",
      "Yeh बल है। Aur kuch?",
    ]);
  });
  it("does not split decimals or abbreviations without a following space", () => {
    expect(feed("g is 9.8 metres per second squared. Right?")).toEqual(["g is 9.8 metres per second squared.", "Right?"]);
  });
  it("waits for the character after a full stop before emitting", () => {
    const s = createSentenceSplitter();
    expect(s.push("This is the first sentence.")).toEqual([]);
    expect(s.push(" Next")).toEqual(["This is the first sentence."]);
    expect(s.flush()).toEqual(["Next"]);
  });
  it("merges very short fragments with the next sentence", () => {
    expect(feed("Achha. Bilkul sahi jawab hai tumhara. Ok.", 2)).toEqual(["Achha. Bilkul sahi jawab hai tumhara.", "Ok."]);
  });
  it("caps long runs at about maxChars, cutting at a comma or space", () => {
    const long = "word ".repeat(60) + "end, more words here without a stop";
    const out = feed(long, 7, { maxChars: 100 });
    for (const p of out) expect(p.length).toBeLessThanOrEqual(100);
    expect(out.join(" ").replace(/\s+/g, " ")).toBe(long.replace(/\s+/g, " ").trim());
  });
  it("findBoundary is undecided at the end unless final", () => {
    expect(findBoundary("Hello.", 0)).toBe(-1);
    expect(findBoundary("Hello.", 0, true)).toBe(6);
    expect(findBoundary("Kya?", 0, true)).toBe(4);
  });
});

describe("voice reply parser", () => {
  it("emits spoken sentences, stops at the marker (even split across chunks), keeps notes", () => {
    const reply = `Dekho, v equals u plus a t. Toh v bees metre per second hoga. Samjhe?\n${NOTES_MARKER}\n$$v = u + at$$\nSteps. Not spoken.`;
    const p = createVoiceReplyParser();
    const said: string[] = [];
    for (let i = 0; i < reply.length; i += 4) said.push(...p.push(reply.slice(i, i + 4)));
    said.push(...p.end());
    expect(said).toEqual(["Dekho, v equals u plus a t.", "Toh v bees metre per second hoga.", "Samjhe?"]);
    expect(p.inNotes).toBe(true);
    expect(p.result()).toEqual({ spoken: said.join(" "), notes: "$$v = u + at$$\nSteps. Not spoken." });
  });
  it("speaks everything when the marker is missing and strips markdown/LaTeX/emojis", () => {
    const p = createVoiceReplyParser();
    const said = [...p.push("**Great** question 😊! Use $F = ma$ here. "), ...p.push("- First step is easy."), ...p.end()];
    expect(said).toEqual(["Great question !", "Use F = ma here.", "First step is easy."]);
    expect(p.result().notes).toBe("");
  });
  it("never leaks a partial marker", () => {
    const p = createVoiceReplyParser();
    const out = [...p.push("Theek hai, chalo shuru karte hain.\n<<NO"), ...p.push("TES>>\nnotes")];
    expect(out).toEqual(["Theek hai, chalo shuru karte hain."]);
    expect(p.end()).toEqual([]);
  });
});

describe("historyToMessages", () => {
  it("keeps the last turns, merges consecutive roles and starts with a user turn", () => {
    const h = (role: "user" | "assistant", content: string) => ({ id: content, role, content, via: "voice" as const, at: 0 });
    const msgs = historyToMessages([h("assistant", "hello"), h("user", "a"), h("assistant", "b"), h("user", "c"), h("user", "d")], 10);
    expect(msgs).toEqual([
      { role: "user", content: "a" },
      { role: "assistant", content: "b" },
      { role: "user", content: "c\nd" },
    ]);
    expect(historyToMessages(Array.from({ length: 30 }, (_, i) => h(i % 2 ? "assistant" : "user", String(i))), 10)).toHaveLength(10);
  });
});

describe("short first sentence", () => {
  it("sends a short opener to TTS as its own first piece, and still merges short later fragments", () => {
    const p = createVoiceReplyParser({ minChars: 12, firstMinChars: 8 });
    const out = [...p.push("Haan, sahi! Dekho, yahan v equals u plus a t lagega. Ab batao?"), ...p.end()];
    expect(out[0]).toBe("Haan, sahi!");
    expect(out[1]).toBe("Dekho, yahan v equals u plus a t lagega.");
  });
  it("without firstMinChars a short opener is merged with the next sentence (old behaviour)", () => {
    const p = createVoiceReplyParser({ minChars: 12 });
    const out = [...p.push("Haan, sahi! Dekho, yahan v equals u plus a t lagega. Ab batao?"), ...p.end()];
    expect(out[0]).toBe("Haan, sahi! Dekho, yahan v equals u plus a t lagega.");
  });
  it("a one-word opener below firstMinChars still waits for the next sentence", () => {
    const p = createVoiceReplyParser({ minChars: 12, firstMinChars: 8 });
    const out = [...p.push("Achha. Dekho, force ka matlab push hai. Samjhe?"), ...p.end()];
    expect(out[0]).toBe("Achha. Dekho, force ka matlab push hai.");
  });
});
