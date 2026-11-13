import { describe, expect, it } from "vitest";
import { ACK_DELAY_MS, ACK_VARIANTS, ackEnabled, ackLang, ackUrl, createAckRotation, shouldPlayAck } from "./voice-ack";
import { LANGUAGES } from "../types";
import { existsSync } from "node:fs";
import { join } from "node:path";

describe("ackEnabled (NEXT_PUBLIC_VOICE_ACK)", () => {
  it("is on by default and off only for 0/false/off/no", () => {
    expect(ackEnabled(undefined)).toBe(true);
    expect(ackEnabled("")).toBe(true);
    expect(ackEnabled("1")).toBe(true);
    for (const v of ["0", "false", "OFF", " no "]) expect(ackEnabled(v)).toBe(false);
  });
});

describe("ack urls", () => {
  it("maps a language code to its folder and 1-based clip", () => {
    expect(ackLang("hi-IN")).toBe("hi");
    expect(ackUrl("ta-IN", 2)).toBe("/audio/ack/ta/2.mp3");
  });
  it("covers every app language with a variant count that matches the generator", () => {
    expect(ACK_VARIANTS).toBe(3);
    expect(LANGUAGES.map((l) => ackLang(l.code)).sort()).toEqual(["bn", "en", "hi", "kn", "mr", "ta", "te"]);
  });
  // The clips are generated once by scripts/voice-bench/make-ack.mjs and committed; skipped until they exist.
  const have = existsSync(join(process.cwd(), "public/audio/ack/hi/1.mp3"));
  it.skipIf(!have)("has every clip on disk", () => {
    for (const l of LANGUAGES) for (let n = 1; n <= ACK_VARIANTS; n++) expect(existsSync(join(process.cwd(), "public", ackUrl(l.code, n)))).toBe(true);
  });
});

describe("createAckRotation", () => {
  it("uses every clip once per bag and never repeats back to back", () => {
    for (let seed = 1; seed < 40; seed++) {
      let x = seed;
      const rand = () => ((x = (x * 16807) % 2147483647) / 2147483647);
      const r = createAckRotation(3, rand);
      const seq = Array.from({ length: 30 }, () => r.next());
      for (let i = 1; i < seq.length; i++) expect(seq[i]).not.toBe(seq[i - 1]);
      for (let b = 0; b < 30; b += 3) expect([...seq.slice(b, b + 3)].sort()).toEqual([1, 2, 3]);
    }
  });
  it("works with a single variant", () => {
    const r = createAckRotation(1);
    expect([r.next(), r.next()]).toEqual([1, 1]);
  });
});

describe("shouldPlayAck", () => {
  const ok = { enabled: true, replyStarted: false, turnStale: false, alreadyPlayed: false };
  it("plays only when enabled, the reply has not started, the turn is live and nothing played yet", () => {
    expect(shouldPlayAck(ok)).toBe(true);
    expect(shouldPlayAck({ ...ok, enabled: false })).toBe(false);
    expect(shouldPlayAck({ ...ok, replyStarted: true })).toBe(false);
    expect(shouldPlayAck({ ...ok, turnStale: true })).toBe(false); // barge-in / interrupt / empty transcript
    expect(shouldPlayAck({ ...ok, alreadyPlayed: true })).toBe(false);
  });
  it("waits about 350 ms", () => {
    expect(ACK_DELAY_MS).toBe(350);
  });
});
