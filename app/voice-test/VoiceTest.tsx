"use client";
import { useRef, useState } from "react";
import type { HistoryItem, LanguageCode, VoiceSession, VoiceState } from "@/lib/types";
import { getLastLatency, startVoiceSession, type VoiceLatency } from "@/lib/client/voice-session";

interface LogEntry {
  t: number;
  kind: "state" | "turn" | "caption" | "latency";
  value: string;
}

declare global {
  interface Window {
    __voice?: { log: LogEntry[]; session: VoiceSession | null; latencies: VoiceLatency[]; maxVigya: number; maxUser: number };
  }
}

export default function VoiceTest() {
  const [state, setState] = useState<VoiceState | "idle">("idle");
  const [turns, setTurns] = useState<HistoryItem[]>([]);
  const [lat, setLat] = useState<VoiceLatency | null>(null);
  const [lang, setLang] = useState<LanguageCode>("hi-IN");
  const session = useRef<VoiceSession | null>(null);
  const vigyaBar = useRef<HTMLDivElement>(null);
  const userBar = useRef<HTMLDivElement>(null);

  const start = async () => {
    const t0 = performance.now();
    const w = (window.__voice ??= { log: [], session: null, latencies: [], maxVigya: 0, maxUser: 0 });
    const log = (kind: LogEntry["kind"], value: string) => w.log.push({ t: Math.round(performance.now() - t0), kind, value });
    try {
      session.current = await startVoiceSession({
        language: lang,
        history: turns,
        onState: (s, d) => {
          log("state", d ? `${s}:${d}` : s);
          setState(s);
          const l = getLastLatency();
          if (l && w.latencies[w.latencies.length - 1] !== l) {
            w.latencies.push(l);
            log("latency", JSON.stringify(l));
            setLat(l);
          }
        },
        onVigyaLevel: (v) => {
          w.maxVigya = Math.max(w.maxVigya, v);
          if (vigyaBar.current) vigyaBar.current.style.width = `${Math.round(v * 100)}%`;
        },
        onUserLevel: (v) => {
          w.maxUser = Math.max(w.maxUser, v);
          if (userBar.current) userBar.current.style.width = `${Math.round(v * 100)}%`;
        },
        onTurn: (item) => {
          log("turn", `${item.role}: ${item.content}`);
          setTurns((t) => [...t, item]);
        },
        onCaption: (c) => c && log("caption", c),
      });
      w.session = session.current;
    } catch (e) {
      log("state", `start_failed:${(e as Error).message}`);
    }
  };

  return (
    <main style={{ padding: 16, fontFamily: "system-ui", maxWidth: 720 }}>
      <h1>Voice engine test</h1>
      <p>
        <select value={lang} onChange={(e) => setLang(e.target.value as LanguageCode)}>
          {["hi-IN", "en-IN", "ta-IN", "te-IN", "mr-IN", "bn-IN", "kn-IN"].map((l) => (
            <option key={l}>{l}</option>
          ))}
        </select>{" "}
        <button id="start" onClick={start}>Start</button> <button onClick={() => session.current?.interrupt()}>Interrupt</button>{" "}
        <button onClick={() => session.current?.end()}>End</button>
      </p>
      <p id="state">State: {state}</p>
      <div style={{ background: "#eee", height: 8 }}><div ref={vigyaBar} style={{ background: "#c06", height: 8, width: 0 }} /></div>
      <div style={{ background: "#eee", height: 8, marginTop: 4 }}><div ref={userBar} style={{ background: "#06c", height: 8, width: 0 }} /></div>
      {lat && <pre id="latency">{JSON.stringify({ sttMode: lat.sttMode, speculative: lat.speculative, endOfSpeechWait: lat.vadHangoverMs, serverVad: lat.serverVadMs, final: lat.finalMs, grace: lat.graceMs, stt: lat.sttMs, llm: lat.llmFirstSentenceMs, tts: lat.ttsFirstAudioMs, totalFromVad: lat.totalMs, totalFromSpeechEnd: lat.totalFromSpeechEndMs }, null, 1)}</pre>}
      <ol id="turns">{turns.map((t) => <li key={t.id}><b>{t.role}</b>: {t.content}</li>)}</ol>
    </main>
  );
}
