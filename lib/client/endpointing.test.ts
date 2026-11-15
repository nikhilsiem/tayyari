import { describe, expect, it } from "vitest";
import { classifyTranscript, DEFAULT_ENDPOINT, hasSpeech, joinFinals, restHoldMs, TurnDetector, wordCount, type EndpointConfig } from "./endpointing";

describe("classifyTranscript", () => {
  it("terminal punctuation means complete", () => {
    for (const t of ["What is Newton's second law?", "Explain it.", "Samajh aa gaya!", "न्यूटन का दूसरा नियम क्या होता है?", "थोड़ा आसान भाषा में समझाइए।", 'He said "stop."', "(is it right?)"]) {
      expect(classifyTranscript(t), t).toBe("complete");
    }
  });
  it("trailing comma, dash, ellipsis or open bracket means incomplete", () => {
    for (const t of ["दीदी,", "So what I want to ask,", "Newton's law -", "I was thinking...", "I was thinking…", "integral of (", "ठीक है;", "और फिर:"]) {
      expect(classifyTranscript(t), t).toBe("incomplete");
    }
  });
  it("hesitations, conjunctions, articles and postpositions at the end mean incomplete", () => {
    for (const t of ["what is the", "what is the force um", "I think uh", "hmm", "explain kinematics and", "ye formula kyunki", "force is equal to mass times", "integral of x squared from", "न्यूटन का दूसरा नियम क्या होता है और", "थोड़ा आसान भाषा में", "बल का", "मतलब", "Tell me about the speed of"]) {
      expect(classifyTranscript(t), t).toBe("incomplete");
    }
  });
  it("an unpunctuated sentence ending in a content word is ambiguous", () => {
    for (const t of ["explain Newton's second law", "mujhe velocity samjhao", "I think so", "what should I do", "tell me", "what is this"]) {
      expect(classifyTranscript(t), t).toBe("ambiguous");
    }
  });
  it("empty text is incomplete", () => {
    expect(classifyTranscript("   ")).toBe("incomplete");
  });
});

describe("text helpers", () => {
  it("joins finals with single spaces and skips blanks", () => {
    expect(joinFinals(["दीदी,", " ", "क्या है?"])).toBe("दीदी, क्या है?");
  });
  it("counts words and detects speech", () => {
    expect(wordCount("a b  c")).toBe(3);
    expect(wordCount("... ?")).toBe(0);
    expect(hasSpeech("...")).toBe(false);
    expect(hasSpeech("हाँ")).toBe(true);
  });
});

const cfg: EndpointConfig = { ...DEFAULT_ENDPOINT };

describe("TurnDetector", () => {
  it("commits a complete final after the short grace, speculating first", () => {
    const d = new TurnDetector(cfg);
    d.speechStart();
    d.partialText("what is");
    expect(d.poll(100).action).toBe("none");
    d.speechEnd(1000);
    expect(d.poll(1100).action).toBe("none"); // waiting for the final
    d.final("What is force?", 1130);
    expect(d.poll(1130)).toMatchObject({ action: "speculate", text: "What is force?", completeness: "complete" });
    expect(d.poll(1131).action).toBe("none"); // speculation reported once
    expect(d.nextDeadline()).toBe(1130 + cfg.completeMs);
    expect(d.poll(1130 + cfg.completeMs - 1).action).toBe("none");
    expect(d.poll(1130 + cfg.completeMs)).toMatchObject({ action: "commit", text: "What is force?", reason: "grace" });
  });

  it("holds an incomplete final longer and does not speculate", () => {
    const d = new TurnDetector(cfg);
    d.speechStart();
    d.speechEnd(0);
    d.final("दीदी,", 130);
    expect(d.poll(130).action).toBe("none");
    expect(d.poll(130 + cfg.completeMs + 50).action).toBe("none");
    expect(d.poll(130 + cfg.incompleteMs)).toMatchObject({ action: "commit", completeness: "incomplete" });
  });

  it("uses the ambiguous grace for unpunctuated text", () => {
    const d = new TurnDetector(cfg);
    d.speechStart();
    d.speechEnd(0);
    d.final("explain Newton's second law", 100);
    expect(d.poll(100).action).toBe("speculate");
    expect(d.poll(100 + cfg.ambiguousMs - 1).action).toBe("none");
    expect(d.poll(100 + cfg.ambiguousMs).action).toBe("commit");
  });

  it("merges the finals of a student who pauses mid-thought and cancels speculation", () => {
    const d = new TurnDetector(cfg);
    // first clause, complete-looking -> speculation
    d.speechStart();
    d.speechEnd(1000);
    d.final("न्यूटन का दूसरा नियम क्या होता है?", 1130);
    expect(d.poll(1130).action).toBe("speculate");
    // student continues before the grace elapsed
    d.speechStart();
    expect(d.poll(1400).action).toBe("none");
    expect(d.nextDeadline()).toBeNull();
    d.speechEnd(3000);
    d.final("थोड़ा आसान भाषा में समझाइए।", 3130);
    // the merged text is new, so it is speculated again
    expect(d.poll(3130)).toMatchObject({ action: "speculate", text: "न्यूटन का दूसरा नियम क्या होता है? थोड़ा आसान भाषा में समझाइए।" });
    expect(d.poll(3130 + cfg.completeMs)).toMatchObject({ action: "commit", text: "न्यूटन का दूसरा नियम क्या होता है? थोड़ा आसान भाषा में समझाइए।" });
  });

  it("never waits beyond maxHoldMs after the last final", () => {
    const d = new TurnDetector({ ...cfg, maxHoldMs: 1000, incompleteMs: 5000 });
    d.speechStart();
    d.speechEnd(0);
    d.final("so basically,", 100);
    expect(d.poll(1099).action).toBe("none");
    expect(d.poll(1100)).toMatchObject({ action: "commit", reason: "max_hold" });
  });

  it("does not decide while the student is speaking", () => {
    const d = new TurnDetector(cfg);
    d.speechStart();
    d.final("hello there?", 10); // a final slipped in while the next utterance already started
    d.speechStart();
    expect(d.poll(99999).action).toBe("none");
    expect(d.isSpeaking).toBe(true);
  });

  it("reports final_timeout with the last partial when the final never comes", () => {
    const d = new TurnDetector(cfg);
    d.speechStart();
    d.partialText("what is the speed");
    d.speechEnd(5000);
    expect(d.poll(5000 + cfg.finalTimeoutMs - 1).action).toBe("none");
    expect(d.nextDeadline()).toBe(5000 + cfg.finalTimeoutMs);
    expect(d.poll(5000 + cfg.finalTimeoutMs)).toEqual({ action: "final_timeout", text: "what is the speed" });
  });

  it("reports noise-only finals as empty once, and ignores them after real speech", () => {
    const d = new TurnDetector(cfg);
    d.speechStart();
    d.speechEnd(0);
    d.final("  ", 100);
    expect(d.poll(100).action).toBe("empty");
    expect(d.poll(101).action).toBe("none");
    d.reset();
    d.speechStart();
    d.speechEnd(0);
    d.final("force", 100);
    d.speechStart();
    d.speechEnd(200);
    d.final("", 300);
    expect(d.poll(300).action).not.toBe("empty");
    expect(d.text).toBe("force");
  });

  it("can disable speculation", () => {
    const d = new TurnDetector({ ...cfg, speculate: false });
    d.speechStart();
    d.speechEnd(0);
    d.final("What is force?", 100);
    expect(d.poll(100).action).toBe("none");
    expect(d.poll(100 + cfg.completeMs).action).toBe("commit");
  });

  it("reset clears everything", () => {
    const d = new TurnDetector(cfg);
    d.speechStart();
    d.speechEnd(0);
    d.final("hi?", 10);
    d.reset();
    expect(d.active).toBe(false);
    expect(d.poll(99999).action).toBe("none");
  });
});

describe("restHoldMs (REST path: how much longer to wait before replying)", () => {
  const c = DEFAULT_ENDPOINT;
  it("replies at once to a finished-sounding sentence", () => {
    expect(restHoldMs("What is Newton's second law?", 0)).toBe(0);
    expect(restHoldMs("न्यूटन का दूसरा नियम क्या है?", 100)).toBe(0);
  });
  it("waits longer when the sentence sounds unfinished", () => {
    expect(restHoldMs("Explain the relation between force and", 0)).toBe(c.incompleteMs);
    expect(restHoldMs("So, if the mass doubles,", 0)).toBe(c.incompleteMs);
    expect(restHoldMs("newton ka doosra niyam aur", 0)).toBe(c.incompleteMs);
  });
  it("waits a short while for a sentence with no end mark", () => {
    expect(restHoldMs("explain newton's second law", 0)).toBe(c.ambiguousMs);
  });
  it("counts transcription time: a slow transcript adds no extra delay", () => {
    expect(restHoldMs("explain newton's second law", 300)).toBe(c.ambiguousMs - 300);
    expect(restHoldMs("explain newton's second law", 5000)).toBe(0);
    expect(restHoldMs("explain the relation between force and", c.incompleteMs + 1)).toBe(0);
  });
});
