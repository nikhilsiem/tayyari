"use client";
// Notes from the teacher's own voice: upload a class recording, or record 1-2 minutes explaining a topic the way
// they teach it. Transcribed by /api/teachers/transcribe and added to the notes under a heading, so answers can cite it.
import { useEffect, useRef, useState } from "react";

const MAX_BYTES = 4_000_000;
const MAX_REC_S = 180;

const ERR: Record<string, string> = {
  too_large: "That file is over 4 MB. Upload a shorter part, or record here instead (much smaller).",
  no_speech: "We could not hear any speech in that recording.",
  not_configured: "Transcription is not set up on this server yet. Paste your notes instead.",
  no_audio: "That file has no audio we can read.",
};

export default function NotesFromAudio({ onText }: { onText: (heading: string, text: string) => void }) {
  const [state, setState] = useState<"idle" | "recording" | "working">("idle");
  const [secs, setSecs] = useState(0);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const rec = useRef<MediaRecorder | null>(null);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => () => (timer.current && clearInterval(timer.current), rec.current?.stream.getTracks().forEach((t) => t.stop())), []);

  const send = async (blob: Blob, name: string, heading: string) => {
    if (blob.size > MAX_BYTES) return setMsg({ ok: false, text: ERR.too_large! });
    setState("working");
    setMsg({ ok: true, text: "Turning your voice into notes… (up to a minute)" });
    const fd = new FormData();
    fd.append("file", blob, name);
    try {
      const r = await fetch("/api/teachers/transcribe", { method: "POST", body: fd });
      const j = (await r.json().catch(() => ({}))) as { text?: string; error?: string };
      if (!r.ok || !j.text) throw new Error(j.error ?? "unavailable");
      onText(heading, j.text);
      setMsg({ ok: true, text: `Added ${j.text.split(/\s+/).length} words from your voice. Check them in the notes box.` });
    } catch (e) {
      setMsg({ ok: false, text: ERR[(e as Error).message] ?? "Could not transcribe right now. Try again, or paste your notes." });
    }
    setState("idle");
  };

  const startRec = async () => {
    setMsg(null);
    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
    } catch {
      return setMsg({ ok: false, text: "Allow the microphone to record, or upload a recording instead." });
    }
    const type = ["audio/webm;codecs=opus", "audio/mp4", "audio/webm"].find((t) => MediaRecorder.isTypeSupported(t));
    const r = new MediaRecorder(stream, { ...(type ? { mimeType: type } : {}), audioBitsPerSecond: 24_000 });
    const chunks: Blob[] = [];
    r.ondataavailable = (e) => e.data.size && chunks.push(e.data);
    r.onstop = () => {
      stream.getTracks().forEach((t) => t.stop());
      if (timer.current) clearInterval(timer.current);
      const mime = r.mimeType || "audio/webm";
      void send(new Blob(chunks, { type: mime }), mime.includes("mp4") ? "voice.m4a" : "voice.webm", "In my own words (voice recording)");
    };
    rec.current = r;
    r.start(1000);
    setSecs(0);
    setState("recording");
    timer.current = setInterval(() => setSecs((s) => (s + 1 >= MAX_REC_S ? (r.state === "recording" && r.stop(), s + 1) : s + 1)), 1000);
  };

  const mmss = `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, "0")}`;
  return (
    <div className="mt-3 rounded-[var(--radius-sm)] border border-dashed border-border-strong/50 p-3">
      <p className="text-sm font-bold">Add notes by voice</p>
      <p className="text-xs text-muted">Explain one topic for 1-2 minutes the way you do in class (Hinglish is fine), or upload a class recording. We write it down and add it to your notes.</p>
      <div className="mt-2 flex flex-wrap gap-2">
        {state === "recording" ? (
          <button type="button" onClick={() => rec.current?.stop()} className="press inline-flex min-h-11 items-center gap-2 rounded-full bg-redpen px-4 text-sm font-bold text-white">
            <span className="h-2.5 w-2.5 animate-pulse rounded-full bg-white" aria-hidden /> Stop ({mmss})
          </button>
        ) : (
          <button type="button" disabled={state === "working"} onClick={() => void startRec()} className="press inline-flex min-h-11 items-center rounded-full border border-border-strong/50 px-4 text-sm font-bold disabled:opacity-50">
            Record now
          </button>
        )}
        <label className={`press inline-flex min-h-11 cursor-pointer items-center rounded-full border border-border-strong/50 px-4 text-sm font-bold ${state !== "idle" ? "pointer-events-none opacity-50" : ""}`}>
          Upload a recording
          <input
            type="file"
            accept="audio/*,.mp3,.m4a,.wav,.ogg,.webm,.mp4"
            className="sr-only"
            onChange={(e) => {
              const f = e.target.files?.[0];
              e.target.value = "";
              if (f) void send(f, f.name, `From my class recording: ${f.name.replace(/\.[a-z0-9]+$/i, "")}`);
            }}
          />
        </label>
      </div>
      {msg && (
        <p role="status" className={`mt-2 text-xs font-semibold ${msg.ok ? "text-accent-strong" : "text-redpen"}`}>
          {msg.text}
        </p>
      )}
    </div>
  );
}
