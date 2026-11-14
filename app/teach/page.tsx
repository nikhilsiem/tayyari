"use client";
// Teacher portal: profile, add notes (paste or upload), see what is saved, and try your own avatar's answers.
import { useCallback, useEffect, useRef, useState } from "react";
import { splitSpeak } from "@/lib/prompts";
import { RATE, SLICE_SECONDS, decodeToMono16k, encodeWav, sliceAtPauses } from "@/lib/teachers/client-audio";
import { VOICES } from "@/lib/teachers/voices";

interface Teacher { id: string; name: string; tagline: string; subjects: string[]; style: string; voice: string; hasPhoto: boolean; status: "draft" | "submitted" | "live" | "suspended" }
const LANGS: [string, string][] = [["", "Detect automatically"], ["en", "English"], ["hi", "Hindi"], ["ta", "Tamil"], ["te", "Telugu"], ["mr", "Marathi"], ["bn", "Bengali"], ["kn", "Kannada"]];
interface Note { id: number; title: string; source: string; words: number; createdAt: string }

const STATUS_TEXT: Record<Teacher["status"], string> = {
  draft: "Draft: add your notes, then ask us to review your page.",
  submitted: "Waiting for approval. Students can't see you yet.",
  live: "Live: students can talk to you.",
  suspended: "Paused. Please contact us.",
};

export default function TeachPage() {
  const [teacher, setTeacher] = useState<Teacher | null>(null);
  const [notes, setNotes] = useState<Note[]>([]);
  const [state, setState] = useState<"loading" | "out" | "in">("loading");
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const [title, setTitle] = useState("");
  const [text, setText] = useState("");
  const [q, setQ] = useState("");
  const [answer, setAnswer] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);
  const recRef = useRef<HTMLInputElement>(null);
  const [recLang, setRecLang] = useState("");
  const [photoKey, setPhotoKey] = useState(0);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const load = useCallback(async () => {
    const res = await fetch("/api/teach/me").catch(() => null);
    if (!res || !res.ok) return setState("out");
    const d = (await res.json()) as { teacher: Teacher; notes: Note[] };
    setTeacher(d.teacher);
    setNotes(d.notes);
    setState("in");
  }, []);
  useEffect(() => void load(), [load]);

  const saveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!teacher) return;
    setMsg("");
    const res = await fetch("/api/teach/me", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: teacher.name, tagline: teacher.tagline, subjects: teacher.subjects, style: teacher.style }),
    });
    setMsg(res.ok ? "Saved." : "Could not save. Try again.");
  };

  const addText = async () => {
    setBusy(true);
    setMsg("");
    const res = await fetch("/api/teach/notes", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ title, text }) }).catch(() => null);
    const d = (await res?.json().catch(() => ({}))) as { added?: number; message?: string; error?: string };
    setMsg(res?.ok ? `Saved ${d.added} note${d.added === 1 ? "" : "s"}.` : d.message ?? "Could not save that.");
    if (res?.ok) (setText(""), setTitle(""), await load());
    setBusy(false);
  };

  const addFile = async (file: File) => {
    setBusy(true);
    setMsg("Reading your file...");
    const form = new FormData();
    form.append("file", file);
    if (title.trim()) form.append("title", title.trim());
    const res = await fetch("/api/teach/notes", { method: "POST", body: form }).catch(() => null);
    const d = (await res?.json().catch(() => ({}))) as { added?: number; message?: string };
    setMsg(res?.ok ? `Saved ${d.added} note${d.added === 1 ? "" : "s"} from ${file.name}.` : d.message ?? "Could not read that file.");
    if (res?.ok) (setTitle(""), await load());
    if (fileRef.current) fileRef.current.value = "";
    setBusy(false);
  };

  const addRecording = async (file: File) => {
    if (file.size > 150 * 1024 * 1024) return setMsg("That recording is larger than 150 MB. Please split it into shorter parts.");
    setBusy(true);
    try {
      setMsg("Opening the recording...");
      const pcm = await decodeToMono16k(file).catch(() => null);
      if (!pcm) {
        setMsg("This browser could not open that file. Try an MP3, M4A or WAV recording, or a short MP4 video in Chrome.");
        return;
      }
      if (pcm.length / RATE > 40 * 60) {
        setMsg("That recording is longer than 40 minutes. Please upload it in parts.");
        return;
      }
      const slices = sliceAtPauses(pcm, SLICE_SECONDS);
      const parts: string[] = [];
      for (let i = 0; i < slices.length; i++) {
        setMsg(`Listening... part ${i + 1} of ${slices.length}`);
        const res = await fetch(`/api/teach/transcribe${recLang ? `?lang=${recLang}` : ""}`, { method: "POST", headers: { "Content-Type": "audio/wav" }, body: encodeWav(slices[i]!) as BodyInit }).catch(() => null);
        if (!res?.ok) {
          setMsg(`Stopped at part ${i + 1} of ${slices.length}: could not transcribe it. Nothing was saved; please try again.`);
          return;
        }
        parts.push(((await res.json()) as { text: string }).text);
      }
      const text = parts.join("\n\n").trim();
      if (text.split(/\s+/).length < 8) return setMsg("I could not hear any speech in that recording.");
      const res = await fetch("/api/teach/notes", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ title: title.trim() || file.name.replace(/\.[^.]+$/, ""), text, source: `recording: ${file.name}` }) }).catch(() => null);
      const d = (await res?.json().catch(() => ({}))) as { added?: number; message?: string };
      setMsg(res?.ok ? `Saved ${d.added} note${d.added === 1 ? "" : "s"} from your recording.` : d.message ?? "Could not save the transcript.");
      if (res?.ok) (setTitle(""), await load());
    } finally {
      setBusy(false);
      if (recRef.current) recRef.current.value = "";
    }
  };

  const addPhoto = async (file: File) => {
    const img = await createImageBitmap(file).catch(() => null);
    if (!img) return setMsg("I could not open that picture.");
    const k = Math.min(1, 640 / Math.max(img.width, img.height));
    const cv = document.createElement("canvas");
    cv.width = Math.round(img.width * k);
    cv.height = Math.round(img.height * k);
    cv.getContext("2d")!.drawImage(img, 0, 0, cv.width, cv.height);
    const blob = await new Promise<Blob | null>((r) => cv.toBlob(r, "image/jpeg", 0.85));
    if (!blob) return setMsg("I could not prepare that picture.");
    const res = await fetch("/api/teach/photo", { method: "POST", headers: { "Content-Type": "image/jpeg" }, body: blob }).catch(() => null);
    setMsg(res?.ok ? "Photo saved." : "Could not save the photo.");
    if (res?.ok) (setPhotoKey((n) => n + 1), await load());
  };

  const chooseVoice = async (voice: string) => {
    if (!teacher) return;
    setTeacher({ ...teacher, voice });
    await fetch("/api/teach/me", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ voice }) });
    audioRef.current?.pause();
    const a = new Audio(`/api/tts/stream?lang=en-IN&teacher=${teacher.id}&text=${encodeURIComponent(`Hello, I am ${teacher.name}. Let us learn something new today.`)}`);
    audioRef.current = a;
    void a.play().catch(() => setMsg("Voice saved. (Could not play the sample.)"));
  };

  const remove = async (id: number) => {
    await fetch(`/api/teach/notes?id=${id}`, { method: "DELETE" });
    await load();
  };

  const ask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!teacher || !q.trim()) return;
    setAnswer("Thinking...");
    const res = await fetch("/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ teacher: teacher.id, language: "en-IN", messages: [{ role: "user", content: q }] }),
    }).catch(() => null);
    if (!res || !res.ok) return setAnswer("Could not get an answer right now.");
    setAnswer(splitSpeak(await res.text()).display || "No answer.");
  };

  if (state === "loading") return <main className="mx-auto max-w-2xl px-4 py-10 text-muted">Loading...</main>;
  if (state === "out")
    return (
      <main className="mx-auto max-w-md px-6 py-16 text-center">
        <h1 className="text-2xl font-extrabold">Tayyari for teachers</h1>
        <p className="mt-3 text-muted">Open the invite link we sent you to sign in. If you lost it, ask us for a new one.</p>
      </main>
    );

  const field = "min-h-11 w-full rounded-xl border border-border bg-card px-3";
  return (
    <main className="mx-auto max-w-2xl space-y-8 px-4 py-8">
      <header>
        <h1 className="text-2xl font-extrabold">Hello, {teacher!.name}</h1>
        <p className="mt-1 text-sm font-semibold text-muted">{STATUS_TEXT[teacher!.status]}</p>
      </header>

      <section className="space-y-3">
        <h2 className="text-lg font-bold">Your page</h2>
        <form onSubmit={saveProfile} className="space-y-3">
          <input className={field} value={teacher!.name} onChange={(e) => setTeacher({ ...teacher!, name: e.target.value })} placeholder="Your name" aria-label="Name" />
          <input className={field} value={teacher!.tagline} onChange={(e) => setTeacher({ ...teacher!, tagline: e.target.value })} placeholder="One line about you" aria-label="Tagline" />
          <input className={field} value={teacher!.subjects.join(", ")} onChange={(e) => setTeacher({ ...teacher!, subjects: e.target.value.split(",").map((s) => s.trim()).filter(Boolean) })} placeholder="Subjects, separated by commas" aria-label="Subjects" />
          <textarea className={`${field} min-h-24 py-2`} value={teacher!.style} onChange={(e) => setTeacher({ ...teacher!, style: e.target.value })} placeholder="How do you teach? Tone, habits, favourite examples." aria-label="Teaching style" />
          <button className="press min-h-11 rounded-xl bg-accent px-5 font-bold text-on-accent">Save</button>
        </form>
        <div className="flex items-center gap-4 pt-2">
          {teacher!.hasPhoto ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img key={photoKey} src={`/api/teach/photo?v=${photoKey}`} alt="Your photo" className="h-20 w-20 rounded-full object-cover" />
          ) : (
            <span className="flex h-20 w-20 items-center justify-center rounded-full bg-surface-2 text-2xl font-bold">{teacher!.name.slice(0, 1)}</span>
          )}
          <label className="text-sm font-semibold">
            Your photo
            <input type="file" accept="image/*" onChange={(e) => e.target.files?.[0] && void addPhoto(e.target.files[0])} className="mt-1 block w-full text-sm font-normal" />
          </label>
        </div>
        <label className="block text-sm font-semibold">
          Your voice (tap to hear it)
          <select className={`${field} mt-1`} value={teacher!.voice} onChange={(e) => void chooseVoice(e.target.value)} aria-label="Voice">
            {VOICES.map((v) => (
              <option key={v.name} value={v.name}>{v.name} · {v.gender} · {v.feel}</option>
            ))}
          </select>
        </label>
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-bold">Add your notes</h2>
        <p className="text-sm text-muted">Upload a PDF, Word (.docx), text or Markdown file (up to 4 MB), or paste text below. Recordings are turned into text for you.</p>
        <input className={field} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Title (optional)" aria-label="Title" />
        <input ref={fileRef} type="file" accept=".pdf,.docx,.txt,.md,.markdown,.csv" disabled={busy} onChange={(e) => e.target.files?.[0] && void addFile(e.target.files[0])} className="block w-full text-sm" aria-label="Upload a file" />
        <div className="rounded-2xl border border-border p-3 text-sm">
          <b>Audio or video lecture</b> (MP3, M4A, WAV, MP4; up to 40 minutes at a time)
          <select className={`${field} mt-2`} value={recLang} onChange={(e) => setRecLang(e.target.value)} aria-label="Language of the recording">
            {LANGS.map(([c, n]) => (
              <option key={c} value={c}>{n}</option>
            ))}
          </select>
          <input ref={recRef} type="file" accept="audio/*,video/*" disabled={busy} onChange={(e) => e.target.files?.[0] && void addRecording(e.target.files[0])} className="mt-2 block w-full" aria-label="Upload a recording" />
          <p className="mt-1 text-muted">It is turned into text in your browser and on our server; only the text is kept.</p>
        </div>
        <textarea className={`${field} min-h-40 py-2`} value={text} onChange={(e) => setText(e.target.value)} placeholder="...or paste your notes here" aria-label="Paste notes" />
        <button onClick={() => void addText()} disabled={busy || text.trim().length < 20} className="press min-h-11 rounded-xl bg-accent px-5 font-bold text-on-accent disabled:opacity-50">Save notes</button>
        {msg && <p role="status" className="text-sm font-semibold">{msg}</p>}
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-bold">Your notes ({notes.length})</h2>
        <ul className="divide-y divide-border rounded-2xl border border-border bg-card">
          {notes.map((n) => (
            <li key={n.id} className="flex items-center justify-between gap-3 p-3 text-sm">
              <span className="min-w-0"><b className="block truncate">{n.title}</b><span className="text-muted">{n.words} words · {n.source}</span></span>
              <button onClick={() => void remove(n.id)} className="press min-h-11 rounded-xl px-3 font-semibold text-danger">Delete</button>
            </li>
          ))}
          {!notes.length && <li className="p-4 text-sm text-muted">Nothing here yet.</li>}
        </ul>
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-bold">Try your avatar</h2>
        <p className="text-sm text-muted">Ask a question a student might ask. The answer comes from your notes.</p>
        <form onSubmit={ask} className="flex gap-2">
          <input className={field} value={q} onChange={(e) => setQ(e.target.value)} placeholder="Ask something..." aria-label="Question" />
          <button className="press min-h-11 rounded-xl bg-accent px-5 font-bold text-on-accent">Ask</button>
        </form>
        {answer && <p className="whitespace-pre-wrap rounded-2xl border border-border bg-card p-4 text-sm">{answer}</p>}
      </section>
    </main>
  );
}
