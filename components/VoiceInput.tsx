"use client";
// "Speak instead of typing" for teachers: records up to 5 minutes, transcribes with /api/teachers/transcribe, and hands
// the text back (Hinglish and regional languages come out as spoken).
import { useEffect, useRef, useState } from "react";
import { MicIcon } from "./icons";

const MAX_S = 300;
const ERR: Record<string, string> = {
  too_large: "That recording is too long. Speak in shorter parts.",
  no_speech: "We could not hear any speech. Try again closer to the mic.",
  not_configured: "Voice typing is not set up on this server yet. Please type instead.",
};

export default function VoiceInput({ onText, label = "Speak your answer" }: { onText: (text: string) => void; label?: string }) {
  const [state, setState] = useState<"idle" | "recording" | "working">("idle");
  const [secs, setSecs] = useState(0);
  const [err, setErr] = useState<string | null>(null);
  const rec = useRef<MediaRecorder | null>(null);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);
  useEffect(() => () => (timer.current && clearInterval(timer.current), rec.current?.stream.getTracks().forEach((t) => t.stop())), []);

  const send = async (blob: Blob, name: string) => {
    setState("working");
    const fd = new FormData();
    fd.append("file", blob, name);
    try {
      const r = await fetch("/api/teachers/transcribe", { method: "POST", body: fd });
      const j = (await r.json().catch(() => ({}))) as { text?: string; error?: string };
      if (!r.ok || !j.text) throw new Error(j.error ?? "unavailable");
      onText(j.text.trim());
    } catch (e) {
      setErr(ERR[(e as Error).message] ?? "Could not turn that into text right now. Try again, or type.");
    }
    setState("idle");
  };

  const start = async () => {
    setErr(null);
    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
    } catch {
      return setErr("Allow the microphone to speak your answer, or type it.");
    }
    const type = ["audio/webm;codecs=opus", "audio/mp4", "audio/webm"].find((t) => MediaRecorder.isTypeSupported(t));
    const r = new MediaRecorder(stream, { ...(type ? { mimeType: type } : {}), audioBitsPerSecond: 24_000 });
    const chunks: Blob[] = [];
    r.ondataavailable = (e) => e.data.size && chunks.push(e.data);
    r.onstop = () => {
      stream.getTracks().forEach((t) => t.stop());
      if (timer.current) clearInterval(timer.current);
      const mime = r.mimeType || "audio/webm";
      void send(new Blob(chunks, { type: mime }), mime.includes("mp4") ? "answer.m4a" : "answer.webm");
    };
    rec.current = r;
    r.start(1000);
    setSecs(0);
    setState("recording");
    timer.current = setInterval(() => setSecs((s) => (s + 1 >= MAX_S ? (r.state === "recording" && r.stop(), s + 1) : s + 1)), 1000);
  };

  const mmss = `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, "0")}`;
  return (
    <div>
      {state === "recording" ? (
        <button type="button" onClick={() => rec.current?.stop()} className="press inline-flex min-h-12 items-center gap-2 rounded-full bg-redpen px-5 text-sm font-bold text-white">
          <span className="h-2.5 w-2.5 animate-pulse rounded-full bg-white" aria-hidden /> Done speaking ({mmss})
        </button>
      ) : (
        <button type="button" disabled={state === "working"} onClick={() => void start()} className="press inline-flex min-h-12 items-center gap-2 rounded-full bg-accent-strong px-5 text-sm font-bold text-on-accent disabled:opacity-60">
          <MicIcon className="h-4 w-4" /> {state === "working" ? "Writing it down…" : label}
        </button>
      )}
      {err && (
        <p role="alert" className="mt-2 text-xs font-semibold text-redpen">
          {err}
        </p>
      )}
    </div>
  );
}
