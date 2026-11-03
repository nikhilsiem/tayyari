import { describe, expect, it } from "vitest";
import { mintVoiceToken, verifyVoiceToken, CLOCK_SKEW_S } from "./voice-token";
import * as relayToken from "../../services/voice-relay/src/token.mjs";
import { sttMode } from "./sarvam";
import { sttMode as relaySttMode, LANGUAGES } from "../../services/voice-relay/src/relay.mjs";
import { LANGUAGES as APP_LANGUAGES } from "../types";

const SECRET = "test-secret-0123456789";
const NOW = 1_800_000_000;

describe("voice token", () => {
  it("round-trips a freshly minted token", () => {
    const { token, expiresAt } = mintVoiceToken(SECRET, 60, NOW);
    expect(expiresAt).toBe(NOW + 60);
    const r = verifyVoiceToken(SECRET, token, NOW + 10);
    expect(r.ok).toBe(true);
    if (r.ok) expect(r.payload).toMatchObject({ iat: NOW, exp: NOW + 60 });
  });
  it("rejects expired tokens (after exp) but accepts exactly at exp", () => {
    const { token } = mintVoiceToken(SECRET, 60, NOW);
    expect(verifyVoiceToken(SECRET, token, NOW + 60).ok).toBe(true);
    expect(verifyVoiceToken(SECRET, token, NOW + 61)).toEqual({ ok: false, reason: "expired" });
  });
  it("rejects a token from the future beyond the skew allowance", () => {
    const { token } = mintVoiceToken(SECRET, 60, NOW + 100);
    expect(verifyVoiceToken(SECRET, token, NOW)).toEqual({ ok: false, reason: "not_yet_valid" });
    const near = mintVoiceToken(SECRET, 60, NOW + CLOCK_SKEW_S).token;
    expect(verifyVoiceToken(SECRET, near, NOW).ok).toBe(true);
  });
  it("rejects a wrong secret, a tampered payload and a tampered signature", () => {
    const { token } = mintVoiceToken(SECRET, 60, NOW);
    expect(verifyVoiceToken("other-secret", token, NOW)).toEqual({ ok: false, reason: "bad_signature" });
    const [v, p, s] = token.split(".");
    const forged = Buffer.from(JSON.stringify({ iat: NOW, exp: NOW + 99999, n: "x" })).toString("base64url");
    expect(verifyVoiceToken(SECRET, `${v}.${forged}.${s}`, NOW)).toEqual({ ok: false, reason: "bad_signature" });
    expect(verifyVoiceToken(SECRET, `${v}.${p}.${s!.slice(0, -2)}AA`, NOW).ok).toBe(false);
  });
  it("rejects malformed input without throwing", () => {
    for (const t of ["", "abc", "v1.a", "v2.a.b", "v1..", undefined, null, 42, "v1." + "a".repeat(600)]) {
      expect(verifyVoiceToken(SECRET, t, NOW).ok).toBe(false);
    }
    expect(verifyVoiceToken("", mintVoiceToken(SECRET).token).ok).toBe(false);
  });
  it("caps the lifetime and requires a secret", () => {
    expect(mintVoiceToken(SECRET, 10 ** 9, NOW).expiresAt).toBe(NOW + 15 * 60);
    expect(() => mintVoiceToken("")).toThrow();
  });
  it("gives every token a distinct nonce", () => {
    expect(mintVoiceToken(SECRET, 60, NOW).token).not.toBe(mintVoiceToken(SECRET, 60, NOW).token);
  });
  it("is interoperable with the relay's copy in both directions", () => {
    const a = mintVoiceToken(SECRET, 60, NOW).token;
    expect(relayToken.verifyVoiceToken(SECRET, a, NOW).ok).toBe(true);
    const b = relayToken.mintVoiceToken(SECRET, 60, NOW).token;
    expect(verifyVoiceToken(SECRET, b, NOW).ok).toBe(true);
    expect(relayToken.verifyVoiceToken(SECRET, a, NOW + 100)).toEqual({ ok: false, reason: "expired" });
  });
});

describe("relay stays in step with the app", () => {
  it("uses the same STT mode rule as lib/server/sarvam.ts", () => {
    for (const l of APP_LANGUAGES) expect(relaySttMode(l.code)).toBe(sttMode(l.code));
  });
  it("accepts every app language", () => {
    for (const l of APP_LANGUAGES) expect(LANGUAGES.has(l.code)).toBe(true);
  });
});
