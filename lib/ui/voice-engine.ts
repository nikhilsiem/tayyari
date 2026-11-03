"use client";
// The one switch between the real voice engine and the demo mock. Loaded lazily so the voice code
// stays out of the first-paint bundle; preload() it when Voice mode mounts so the tap that starts
// a call can call startVoiceSession synchronously (AudioContext / getUserMedia need the gesture).
import type { VoiceSession, VoiceSessionOptions } from "@/lib/types";

export interface VoiceEngine {
  startVoiceSession(opts: VoiceSessionOptions): Promise<VoiceSession>;
}

export function isDemo(): boolean {
  if (typeof window === "undefined") return false;
  try {
    const q = new URLSearchParams(window.location.search).get("demo");
    if (q === "1") sessionStorage.setItem("tayyari.demo", "1");
    if (q === "0") sessionStorage.removeItem("tayyari.demo");
    return sessionStorage.getItem("tayyari.demo") === "1";
  } catch {
    return false;
  }
}

const cache: Partial<Record<"real" | "mock", Promise<VoiceEngine>>> = {};

export function loadVoiceEngine(demo: boolean): Promise<VoiceEngine> {
  const k = demo ? "mock" : "real";
  cache[k] ??= demo ? import("./voice-session-mock") : import("@/lib/client/voice-session");
  return cache[k]!;
}

/** Error codes from the engine that end the call (others are transient; the engine recovers). */
export const FATAL_VOICE_ERRORS = new Set(["mic_denied", "no_microphone", "unsupported"]);
