"use client";
// Owns one voice call: engine lifecycle, state, mute, wake lock and level refs. Lives above the
// Text/Voice switch so a call keeps going while the student reads the chat. Levels are written to
// refs (never React state) because they change every audio frame.
import { useCallback, useEffect, useRef, useState } from "react";
import type { Exam, HistoryItem, LanguageCode, VoiceSession, VoiceState } from "@/lib/types";
import { unlockAudio } from "@/lib/client/speech";
import { FATAL_VOICE_ERRORS, loadVoiceEngine, type VoiceEngine } from "./voice-engine";

export type CallPhase = "idle" | "live";

interface Opts {
  lang: LanguageCode;
  exam: Exam;
  level?: string;
  name?: string;
  demo: boolean;
  getHistory: () => HistoryItem[];
  onTurn: (item: HistoryItem) => void;
  onEnded?: (durationMs: number, exchanges: number) => void;
}

type WakeLockSentinelLike = { release(): Promise<void> };

export function useVoiceCall(o: Opts) {
  const [phase, setPhase] = useState<CallPhase>("idle");
  const [state, setState] = useState<VoiceState>("connecting");
  const [detail, setDetail] = useState<string | undefined>();
  const [muted, setMutedState] = useState(false);
  const [startedAt, setStartedAt] = useState(0);
  const vigyaLevelRef = useRef(0);
  const userLevelRef = useRef(0);
  /** The sentence Vigya is saying now (drives blinks at sentence starts and brow raises for questions). */
  const captionRef = useRef("");
  /** The same sentence as state (changes once per sentence, not per frame) for on-screen captions, and the student's last line. */
  const [caption, setCaption] = useState("");
  const [heard, setHeard] = useState("");
  const [heardOther, setHeardOther] = useState(false);
  /** Source of the reply being spoken (cited note / sent to the teacher), cleared when the student speaks again. */
  const [grounding, setGrounding] = useState<NonNullable<HistoryItem["grounding"]> | null>(null);
  /** Last reply time (student stopped speaking -> first audio), shown in the call. */
  const [latencyMs, setLatencyMs] = useState<number | null>(null);
  const sessionRef = useRef<VoiceSession | null>(null);
  const engineRef = useRef<VoiceEngine | null>(null);
  const genRef = useRef(0);
  const optsRef = useRef(o);
  optsRef.current = o;
  const wakeRef = useRef<WakeLockSentinelLike | null>(null);
  const startedRef = useRef(0);
  const exchangesRef = useRef(0);

  /** Fetch the engine module ahead of the tap. */
  const preload = useCallback(() => {
    loadVoiceEngine(optsRef.current.demo)
      .then((e) => (engineRef.current = e))
      .catch(() => {});
  }, []);

  const start = useCallback(() => {
    if (sessionRef.current) return;
    const gen = ++genRef.current;
    unlockAudio(); // inside the tap
    setPhase("live");
    setState("connecting");
    setDetail(undefined);
    setMutedState(false);
    setCaption("");
    setHeard("");
    startedRef.current = Date.now();
    exchangesRef.current = 0;
    setStartedAt(startedRef.current);
    const p = optsRef.current;
    const run = (engine: VoiceEngine) =>
      engine
        .startVoiceSession({
          language: p.lang,
          exam: p.exam,
          level: p.level,
          name: p.name,
          history: p.getHistory().slice(-12),
          onState: (s, d) => {
            if (gen !== genRef.current) return;
            setState(s);
            setDetail(d);
          },
          onVigyaLevel: (l) => (vigyaLevelRef.current = l),
          onUserLevel: (l) => (userLevelRef.current = l),
          onCaption: (c) => {
            captionRef.current = c;
            setCaption(c);
          },
          onGrounding: (g) => gen === genRef.current && setGrounding(g),
          onLatency: (ms) => gen === genRef.current && setLatencyMs(ms),
          onTurn: (item) => {
            if (gen !== genRef.current) return;
            if (item.role === "user") {
              exchangesRef.current++;
              setHeard(item.content);
              setHeardOther(item.heardOther === true);
              setGrounding(null);
            }
            optsRef.current.onTurn(item);
          },
        })
        .then((s) => {
          if (gen !== genRef.current) return s.end();
          sessionRef.current = s;
        })
        .catch((e: { code?: string }) => {
          if (gen !== genRef.current) return;
          setState("error");
          setDetail(e?.code && FATAL_VOICE_ERRORS.has(e.code) ? e.code : "unsupported");
        });
    // Called synchronously when preloaded, so the engine sees the user gesture.
    if (engineRef.current) void run(engineRef.current);
    else
      void loadVoiceEngine(p.demo)
        .then((e) => ((engineRef.current = e), run(e)))
        .catch(() => {
          setState("error");
          setDetail("network");
        });
  }, []);

  const end = useCallback(() => {
    genRef.current++;
    sessionRef.current?.end();
    sessionRef.current = null;
    vigyaLevelRef.current = 0;
    userLevelRef.current = 0;
    captionRef.current = "";
    setCaption("");
    setHeard("");
    if (startedRef.current) optsRef.current.onEnded?.(Date.now() - startedRef.current, exchangesRef.current);
    startedRef.current = 0;
    setPhase("idle");
  }, []);

  const interrupt = useCallback(() => sessionRef.current?.interrupt(), []);
  const sendNow = useCallback(() => sessionRef.current?.sendNow(), []);
  const sendText = useCallback((text: string) => sessionRef.current?.sendText(text), []);
  const toggleMute = useCallback(() => {
    setMutedState((m) => {
      sessionRef.current?.setMuted(!m);
      return !m;
    });
  }, []);
  /** Retry after a fatal error: tear down and start again (must be called from a tap). */
  const retry = useCallback(() => {
    genRef.current++;
    sessionRef.current?.end();
    sessionRef.current = null;
    start();
  }, [start]);

  // Keep the screen awake during a call.
  useEffect(() => {
    if (phase !== "live") return;
    const nav = navigator as Navigator & { wakeLock?: { request(t: "screen"): Promise<WakeLockSentinelLike> } };
    if (!nav.wakeLock) return;
    let alive = true;
    const acquire = () => {
      if (document.visibilityState !== "visible") return;
      nav.wakeLock!.request("screen").then(
        (s) => (alive ? (wakeRef.current = s) : void s.release().catch(() => {})),
        () => {},
      );
    };
    acquire();
    document.addEventListener("visibilitychange", acquire);
    return () => {
      alive = false;
      document.removeEventListener("visibilitychange", acquire);
      void wakeRef.current?.release().catch(() => {});
      wakeRef.current = null;
    };
  }, [phase]);

  // End the call if the component goes away (route change).
  useEffect(
    () => () => {
      genRef.current++;
      sessionRef.current?.end();
      sessionRef.current = null;
    },
    [],
  );

  return { phase, state, detail, muted, startedAt, caption, heard, heardOther, grounding, latencyMs, vigyaLevelRef, userLevelRef, captionRef, preload, start, end, retry, interrupt, sendNow, sendText, toggleMute };
}

export type VoiceCall = ReturnType<typeof useVoiceCall>;
