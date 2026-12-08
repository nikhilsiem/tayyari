"use client";
// Create or edit an AI teacher: photo -> lips and eyes -> profile -> voice -> teaching style -> notes -> publish.
// The photo is resized in the browser (at most 768 px, JPEG) before upload. Nothing is sent until "Create".
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import Avatar from "./Avatar";
import NotesFromAudio from "./NotesFromAudio";
import { CameraIcon, CheckIcon, ChevronLeftIcon, PauseIcon, PlayIcon, SparkleIcon } from "./icons";
import type { Box } from "@/lib/persona";
import {
  CONSENT_POINTS,
  DEFAULT_FACE_BOXES,
  SUBJECTS,
  TEACHER_LIMITS,
  VOICES,
  type Teacher,
  type TeacherGender,
  type TeacherSubject,
} from "@/lib/teachers";
import { rememberOwned, selectTeacher } from "@/lib/ui/teacher";

type Eyes = { left: Box; right: Box };
type Target = "mouth" | "left" | "right";

const SUBJECT_LABEL: Record<TeacherSubject, string> = { physics: "Physics", chemistry: "Chemistry", maths: "Maths", biology: "Biology" };
/** Tap-to-add habits, so a teacher does not face an empty box (the text stays editable). */
const STYLE_CHIPS = [
  "Real-life examples first (cricket, kitchen, bike), then the formula.",
  "Speaks Hinglish, the way I talk in class.",
  "Asks the student one question back to check understanding.",
  "Ends with one shortcut trick for the exam.",
  "Strict about writing given data, formula and units.",
  "Quotes NCERT lines word for word for NEET.",
  "Patient and encouraging; calls students 'beta'.",
];

const STYLE_EXAMPLES = [
  "I always start with a real-life example (cricket, kitchen, bike) before the formula. I call students 'beta'. I give one shortcut trick for JEE at the end.",
  "Strict but kind. I make students write the given data first, then the formula, then units. I repeat NCERT lines word for word for NEET.",
];

/** Resize to at most `max` px on the long side and encode as JPEG. */
async function resizePhoto(file: File, max = 768): Promise<string> {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((ok, bad) => {
      const i = new Image();
      i.onload = () => ok(i);
      i.onerror = () => bad(new Error("not an image"));
      i.src = url;
    });
    const scale = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
    const c = document.createElement("canvas");
    c.width = Math.round(img.naturalWidth * scale);
    c.height = Math.round(img.naturalHeight * scale);
    c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height);
    for (const q of [0.86, 0.75, 0.6]) {
      const d = c.toDataURL("image/jpeg", q);
      if ((d.length * 3) / 4 < TEACHER_LIMITS.portraitBytes) return d;
    }
    return c.toDataURL("image/jpeg", 0.5);
  } finally {
    URL.revokeObjectURL(url);
  }
}

function Range({ label, value, onChange, max }: { label: string; value: number; onChange: (v: number) => void; max: number }) {
  return (
    <label className="grid grid-cols-[4.5rem_1fr] items-center gap-2 text-xs font-semibold text-muted">
      {label}
      <input type="range" min={0.005} max={max} step={0.001} value={value} onChange={(e) => onChange(Number(e.target.value))} className="h-8 w-full accent-[var(--accent)]" />
    </label>
  );
}

/** One step of the creator. Every step is always shown, so the numbers run 1-6 (NN/g: a wizard's steps stay visible);
 * a step that needs an earlier one is shown locked with the reason. */
function Section({ n, title, hint, locked, children }: { n: number; title: string; hint?: string; locked?: string; children?: React.ReactNode }) {
  return (
    <section className={`card p-4 ${locked ? "opacity-70" : ""}`} aria-disabled={!!locked || undefined}>
      <h2 className="flex items-center gap-2.5 text-[1.05rem] font-extrabold">
        <span className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-sm ${locked ? "bg-surface-3 text-muted" : "bg-accent-strong text-on-accent"}`}>{n}</span>
        {title}
      </h2>
      {locked ? (
        <p className="mt-1 pl-[2.6rem] text-sm text-muted">{locked}</p>
      ) : (
        <>
          {hint && <p className="mt-1 text-sm text-muted">{hint}</p>}
          <div className="mt-3">{children}</div>
        </>
      )}
    </section>
  );
}

export interface EditorInitial extends Partial<Teacher> {
  notes?: string;
}

export default function TeacherEditor({ initial, editKey }: { initial?: EditorInitial; editKey?: string }) {
  const router = useRouter();
  const editing = !!initial?.id;
  const [photo, setPhoto] = useState<string | null>(null); // new upload (data URL)
  const [removed, setRemoved] = useState(false); // the saved photo is to be removed (students see initials)
  const [name, setName] = useState(initial?.name ?? "");
  const [gender, setGender] = useState<TeacherGender>(initial?.gender ?? "female");
  const [tagline, setTagline] = useState(initial?.tagline ?? "");
  const [subjects, setSubjects] = useState<TeacherSubject[]>(initial?.subjects ?? ["physics"]);
  const [voiceId, setVoiceId] = useState(initial?.voiceId ?? "lakshmi");
  const [style, setStyle] = useState(initial?.style ?? "");
  const [notes, setNotes] = useState(initial?.notes ?? "");
  const [mouth, setMouth] = useState<Box>(initial?.mouth ?? DEFAULT_FACE_BOXES.mouth);
  const [eyes, setEyes] = useState<Eyes>(initial?.eyes ?? DEFAULT_FACE_BOXES.eyes);
  const [target, setTarget] = useState<Target>("mouth");
  const [agreed, setAgreed] = useState<boolean[]>(() => CONSENT_POINTS.map(() => editing));
  const consent = agreed.every(Boolean);
  // Whose AI this is: the creator's own, or someone else's with their written permission.
  const [whose, setWhose] = useState<"self" | "permission" | null>(editing ? "self" : null);
  const [permFrom, setPermFrom] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [playing, setPlaying] = useState<string | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const levelRef = useRef(0);
  const [talk, setTalk] = useState(true);

  // Draft autosave (new teachers only): the text fields survive a reload or a closed tab. The photo is re-picked.
  const DRAFT_KEY = "tayyari.teacherDraft";
  const [draftReady, setDraftReady] = useState(editing);
  useEffect(() => {
    if (editing) return;
    try {
      const d = JSON.parse(localStorage.getItem(DRAFT_KEY) ?? "null") as Partial<Record<"name" | "gender" | "tagline" | "style" | "notes" | "voiceId", string>> & { subjects?: TeacherSubject[] } | null;
      if (d) {
        if (d.name) setName(d.name);
        if (d.gender === "male" || d.gender === "female") setGender(d.gender);
        if (d.tagline) setTagline(d.tagline);
        if (d.style) setStyle(d.style);
        if (d.notes) setNotes(d.notes);
        if (d.voiceId) setVoiceId(d.voiceId);
        if (Array.isArray(d.subjects) && d.subjects.length) setSubjects(d.subjects);
      }
    } catch {}
    setDraftReady(true);
  }, [editing]);
  useEffect(() => {
    if (editing || !draftReady) return;
    const id = setTimeout(() => {
      try {
        localStorage.setItem(DRAFT_KEY, JSON.stringify({ name, gender, tagline, style, notes, voiceId, subjects }));
      } catch {}
    }, 500);
    return () => clearTimeout(id);
  }, [editing, draftReady, name, gender, tagline, style, notes, voiceId, subjects]);

  const portrait = photo ?? (removed ? null : initial?.portrait) ?? null;
  const voices = useMemo(() => VOICES.filter((v) => v.gender === gender), [gender]);
  useEffect(() => {
    if (!voices.some((v) => v.id === voiceId)) setVoiceId(voices[0]!.id);
  }, [voices, voiceId]);

  // Synthetic speech envelope so the teacher can see the lips move while aligning.
  useEffect(() => {
    if (!talk) {
      levelRef.current = 0;
      return;
    }
    let raf = 0;
    const tick = (now: number) => {
      const s = now / 1000;
      const syll = Math.max(0, Math.sin(s * 11)) * (0.55 + 0.45 * Math.sin(s * 2.7));
      levelRef.current = Math.min(1, syll * (Math.sin(s * 0.9) > -0.6 ? 1 : 0));
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [talk]);

  const onFile = async (f: File | undefined) => {
    if (!f) return;
    setError(null);
    try {
      setPhoto(await resizePhoto(f));
      setMouth(DEFAULT_FACE_BOXES.mouth);
      setEyes(DEFAULT_FACE_BOXES.eyes);
      setTarget("mouth");
    } catch {
      setError("That file is not a photo we can read. Try a JPG or PNG.");
    }
  };

  /** Tap the photo: place the current target there, then move on to the next one. */
  const place = (e: React.MouseEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    const cx = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width));
    const cy = Math.min(1, Math.max(0, (e.clientY - r.top) / r.height));
    if (target === "mouth") {
      setMouth((m) => ({ ...m, cx, cy }));
      setTarget("left");
    } else if (target === "left") {
      setEyes((ey) => ({ left: { ...ey.left, cx, cy }, right: { ...ey.right, cx: Math.min(0.98, 2 * mouth.cx - cx), cy } }));
      setTarget("right");
    } else {
      // Size every box from the eye distance (ratios measured on Vigya's calibrated portrait), so 3 taps fit any photo.
      const img = e.currentTarget.querySelector("img");
      const aspect = img && img.naturalWidth ? img.naturalHeight / img.naturalWidth : 1;
      const left = eyes.left;
      const d = Math.max(0.02, Math.abs(cx - left.cx));
      const eye = { w: d * 0.53, h: (d * 0.21) / aspect };
      setEyes({ left: { ...left, ...eye }, right: { cx, cy, ...eye } });
      setMouth((m) => ({ ...m, w: d * 0.81, h: (d * 0.27) / aspect }));
      setTarget("mouth");
    }
  };

  const preview = (id: string) => {
    audioRef.current?.pause();
    if (playing === id) return setPlaying(null);
    const line = `Namaste! I am ${name.trim() || "your teacher"}. Chalo, aaj projectile motion samajhte hain, bilkul aasaan tareeke se.`;
    const a = new Audio(`/api/tts/stream?lang=hi-IN&voice=${encodeURIComponent(id)}&text=${encodeURIComponent(line)}`);
    audioRef.current = a;
    setPlaying(id);
    a.onended = a.onerror = () => setPlaying(null);
    void a.play().catch(() => setPlaying(null));
  };

  const toggleSubject = (s: TeacherSubject) => setSubjects((cur) => (cur.includes(s) ? (cur.length > 1 ? cur.filter((x) => x !== s) : cur) : [...cur, s]));

  const [notesInfo, setNotesInfo] = useState<string | null>(null);
  const onNotesFile = async (f: File | undefined) => {
    if (!f) return;
    setError(null);
    const room = TEACHER_LIMITS.notes - notes.length - 2;
    if (room < 200) return setError("Your notes are full. Remove some text first.");
    const append = (text: string) => setNotes((n) => ((n ? `${n}\n\n` : "") + text).slice(0, TEACHER_LIMITS.notes));
    if (/\.pdf$/i.test(f.name) || f.type === "application/pdf") {
      setNotesInfo(`Reading ${f.name}…`);
      try {
        const { pdfToText } = await import("@/lib/client/pdf-text");
        const r = await pdfToText(f, room);
        if (!r.text) {
          setNotesInfo(null);
          return setError("This PDF has no text we can read (it looks like scanned pages). Paste the text, or upload a typed PDF.");
        }
        append(r.text);
        setNotesInfo(`Added ${r.pages - r.emptyPages} of ${r.pages} pages from ${f.name}${r.emptyPages ? ` (${r.emptyPages} scanned pages skipped)` : ""}${r.text.length >= room ? ". Notes are now full; the rest was left out." : "."}`);
      } catch {
        setNotesInfo(null);
        setError("Could not read that PDF. Try another file, or paste the text.");
      }
      return;
    }
    if (!/\.(txt|md|markdown|csv)$/i.test(f.name) && !f.type.startsWith("text/")) return setError("Notes can be a PDF, .txt or .md file. You can also paste the text.");
    append((await f.text()).slice(0, room));
    setNotesInfo(`Added ${f.name}.`);
  };

  const submit = async () => {
    setError(null);
    if (name.trim().length < 2) return setError("Add the name students know you by.");
    if (!editing && !whose) return setError("Say whose AI this is, under \"Your consent\".");
    if (!editing && whose === "permission" && permFrom.trim().length < 2) return setError("Write the name of the person who gave you written permission.");
    if (!consent) return setError("Please read and tick every point under \"Your consent\".");
    setBusy(true);
    const body = {
      name,
      gender,
      tagline,
      subjects,
      voiceId,
      style,
      notes,
      mouth,
      eyes,
      ...(photo ? { portrait: photo } : editing && removed ? { portrait: "" } : {}),
      ...(editing ? {} : { consent: true, declaration: whose === "permission" ? { kind: "permission", from: permFrom } : { kind: "self" } }),
    };
    try {
      const res = await fetch(editing ? `/api/teachers/${initial!.id}` : "/api/teachers", {
        method: editing ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json", ...(editKey ? { "x-edit-key": editKey } : {}) },
        body: JSON.stringify(body),
      });
      const json = (await res.json().catch(() => ({}))) as { teacher?: Teacher; editKey?: string; error?: string };
      if (!res.ok || !json.teacher) throw new Error(json.error ?? `HTTP ${res.status}`);
      if (json.editKey) rememberOwned(json.teacher.id, json.editKey);
      selectTeacher(json.teacher);
      if (!editing) try { localStorage.removeItem(DRAFT_KEY); } catch {}
      router.push(`/teach/${json.teacher.id}${editing ? "" : "?created=1"}`);
    } catch (e) {
      const code = (e as Error).message;
      setError(
        code === "rate_limited"
          ? "Too many teachers created from this network. Try again in a while."
          : code === "portrait_too_large"
            ? "The photo is too large. Try another one."
            : `Could not save (${code}). Please try again.`,
      );
      setBusy(false);
    }
  };

  const boxStyle = (b: Box, color: string, active: boolean) => ({
    left: `${(b.cx - b.w / 2) * 100}%`,
    top: `${(b.cy - b.h / 2) * 100}%`,
    width: `${b.w * 100}%`,
    height: `${b.h * 100}%`,
    border: `2px solid ${color}`,
    boxShadow: active ? `0 0 0 3px ${color}55` : undefined,
  });

  return (
    <main className="page-col space-y-4 px-4 pb-16 pt-[max(1rem,env(safe-area-inset-top))]">
      <div className="flex items-center gap-2">
        <Link href={editing ? `/teach/${initial!.id}` : "/for-teachers"} className="press inline-flex h-11 w-11 items-center justify-center rounded-full border border-border bg-card" aria-label="Back">
          <ChevronLeftIcon className="h-5 w-5" />
        </Link>
        <h1 className="text-xl font-extrabold tracking-tight">{editing ? `Edit ${initial!.name}` : "Create your AI teacher"}</h1>
      </div>
      {!editing && <p className="text-sm text-muted">About 2 minutes. Your students get answers in your way of teaching, from your notes, any time: you check them until you trust it. Your name, a voice you choose, and your photo if you want.</p>}

      <Section n={1} title="Your photo (optional)" hint="Front-facing, good light, mouth closed, head and shoulders. It must be your own photo, or used with the person's consent. You can skip it: students then see your initials, and you can add a photo later.">
        <label className="press flex min-h-14 cursor-pointer items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-border bg-surface-2 px-4 text-sm font-bold">
          <CameraIcon className="h-5 w-5" /> {portrait ? "Change photo" : "Upload or take a photo"}
          <input type="file" accept="image/*" className="sr-only" onChange={(e) => void onFile(e.target.files?.[0])} />
        </label>
        {portrait && (
          <button
            type="button"
            onClick={() => {
              setPhoto(null);
              setRemoved(true);
            }}
            className="press mt-2 min-h-11 w-full rounded-full border border-border text-sm font-bold"
          >
            Remove the photo: students see my initials
          </button>
        )}
        {removed && !photo && initial?.portrait && <p className="mt-2 text-xs text-muted">Your photo is removed when you save. Students will see your initials.</p>}
      </Section>

      {!portrait && <Section n={2} title="Line up your lips and eyes" locked="Only with a photo: you tap your lips and eyes so the face can talk. Skip this step if you have no photo." />}
      {portrait && (
        <Section n={2} title="Line up your lips and eyes" hint="Tap the photo: first the middle of your lips, then the centre of each eye. Use the sliders to fit the boxes. The preview on the right moves the lips the way your teacher will when talking.">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <div className="relative cursor-crosshair overflow-hidden rounded-2xl" onClick={place}>
                <img src={portrait} alt="Your photo" className="block h-auto w-full select-none" draggable={false} />
                <span className="pointer-events-none absolute rounded" style={boxStyle(mouth, "#22d3ee", target === "mouth")} />
                <span className="pointer-events-none absolute rounded" style={boxStyle(eyes.left, "#4ade80", target === "left")} />
                <span className="pointer-events-none absolute rounded" style={boxStyle(eyes.right, "#4ade80", target === "right")} />
              </div>
              <p className="mt-2 text-xs font-bold text-accent-strong">Next tap: {target === "mouth" ? "middle of the lips" : target === "left" ? "your right eye (on the left of the photo)" : "your left eye"}</p>
            </div>
            <div>
              <Avatar key={portrait} portrait={portrait} mouth={mouth} eyes={eyes} levelRef={levelRef} state={talk ? "speaking" : "idle"} alt="Preview" className="aspect-[4/5] w-full overflow-hidden rounded-2xl" />
              <button type="button" onClick={() => setTalk((v) => !v)} className="press mt-2 min-h-10 w-full rounded-full border border-border text-xs font-bold">
                {talk ? "Stop talking preview" : "Talking preview"}
              </button>
            </div>
          </div>
          <div className="mt-3 space-y-1.5">
            <Range label="Lips width" value={mouth.w} max={0.4} onChange={(w) => setMouth((m) => ({ ...m, w }))} />
            <Range label="Lips height" value={mouth.h} max={0.12} onChange={(h) => setMouth((m) => ({ ...m, h }))} />
            <Range label="Eye width" value={eyes.left.w} max={0.2} onChange={(w) => setEyes((e) => ({ left: { ...e.left, w }, right: { ...e.right, w } }))} />
            <Range label="Eye height" value={eyes.left.h} max={0.08} onChange={(h) => setEyes((e) => ({ left: { ...e.left, h }, right: { ...e.right, h } }))} />
          </div>
        </Section>
      )}

      <Section n={3} title="About you">
        <div className="space-y-3">
          <label className="block text-sm font-bold">
            Name students know you by
            <input value={name} maxLength={TEACHER_LIMITS.name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Sharma Sir, Priya Ma'am" className="mt-1 block min-h-12 w-full rounded-xl border border-border bg-bg px-3 font-normal" />
          </label>
          <div className="text-sm font-bold">
            The AI speaks about itself as
            <div className="mt-1 flex gap-2">
              {(["female", "male"] as const).map((g) => (
                <button key={g} type="button" onClick={() => setGender(g)} aria-pressed={gender === g} className={`press min-h-11 flex-1 rounded-full border px-4 font-bold ${gender === g ? "border-accent bg-accent-soft text-accent-strong" : "border-border bg-card"}`}>
                  {g === "female" ? "Woman (ma'am, didi)" : "Man (sir, bhaiya)"}
                </button>
              ))}
            </div>
          </div>
          <label className="block text-sm font-bold">
            One line for students
            <input value={tagline} maxLength={TEACHER_LIMITS.tagline} onChange={(e) => setTagline(e.target.value)} placeholder="e.g. 12 years teaching JEE physics in Kota" className="mt-1 block min-h-12 w-full rounded-xl border border-border bg-bg px-3 font-normal" />
          </label>
          <div className="text-sm font-bold">
            Subjects
            <div className="mt-1 flex flex-wrap gap-2">
              {SUBJECTS.map((s) => (
                <button key={s} type="button" onClick={() => toggleSubject(s)} aria-pressed={subjects.includes(s)} className={`press min-h-11 rounded-full border px-4 text-sm font-bold ${subjects.includes(s) ? "border-accent bg-accent-soft text-accent-strong" : "border-border bg-card"}`}>
                  {subjects.includes(s) && <CheckIcon className="-ml-1 mr-1 inline h-4 w-4" />}
                  {SUBJECT_LABEL[s]}
                </button>
              ))}
            </div>
          </div>
        </div>
      </Section>

      <Section n={4} title="Choose a voice" hint="Every voice speaks English, Hindi, Tamil, Telugu, Marathi, Bengali and Kannada. Tap play to hear it.">
        <div className="grid gap-2">
          {voices.map((v) => (
            <div key={v.id} className={`flex items-center gap-3 rounded-2xl border p-2 pl-3 ${voiceId === v.id ? "border-accent bg-accent-soft/50" : "border-border"}`}>
              <button type="button" onClick={() => setVoiceId(v.id)} className="flex min-h-11 flex-1 flex-col items-start text-left">
                <span className="font-bold">{v.label}</span>
                <span className="text-xs text-muted">{v.note}</span>
              </button>
              <button type="button" onClick={() => preview(v.id)} className="press inline-flex h-11 w-11 items-center justify-center rounded-full bg-card shadow-[var(--shadow-sm)]" aria-label={`Play ${v.label}`}>
                {playing === v.id ? <PauseIcon className="h-5 w-5" /> : <PlayIcon className="h-5 w-5" />}
              </button>
            </div>
          ))}
        </div>
        <p className="mt-2 text-xs text-muted">Your own cloned voice is coming soon.</p>
      </Section>

      <Section n={5} title="How you teach" hint="Your tone, habits, tricks and what you insist on. The AI follows it, but safety and honesty rules always come first.">
        <textarea value={style} maxLength={TEACHER_LIMITS.style} onChange={(e) => setStyle(e.target.value)} rows={4} placeholder={STYLE_EXAMPLES[0]} className="block w-full rounded-xl border border-border bg-bg p-3 text-sm" />
        <p className="mt-3 text-xs font-bold text-muted">Tap to add</p>
        <div className="mt-1.5 flex flex-wrap gap-2">
          {STYLE_CHIPS.map((c) => {
            const on = style.includes(c);
            return (
              <button
                key={c}
                type="button"
                aria-pressed={on}
                onClick={() => setStyle((v) => (on ? v.replace(c, "").replace(/\s{2,}/g, " ").trim() : `${v.trim()} ${c}`.trim().slice(0, TEACHER_LIMITS.style)))}
                className={`press min-h-11 rounded-[var(--radius-sm)] border px-3 text-left text-[0.8125rem] font-semibold ${on ? "border-accent bg-accent-soft text-fg" : "border-border-strong/40 bg-card"}`}
              >
                {on ? "✓ " : "+ "}
                {c}
              </button>
            );
          })}
        </div>
        <div className="mt-2 flex">
          <span className="ml-auto self-center text-xs text-muted">
            {style.length}/{TEACHER_LIMITS.style}
          </span>
        </div>
      </Section>

      <Section n={6} title="Your notes (optional)" hint="Paste your class notes, formula sheets or tricks. Your teacher answers from these first, in your words. Start a topic with a heading line like '# Projectile motion'.">
        <textarea value={notes} onChange={(e) => setNotes(e.target.value.slice(0, TEACHER_LIMITS.notes))} rows={7} placeholder={"# Projectile motion\nRange R = u² sin 2θ / g. Maximum at 45°, because sin 90° = 1.\nMy trick: complementary angles give the same range.\n\n# Friction\n..."} className="block w-full rounded-xl border border-border bg-bg p-3 font-mono text-xs" />
        <div className="mt-2 flex items-center gap-2 text-xs text-muted">
          <label className="press inline-flex min-h-9 cursor-pointer items-center rounded-full border border-border px-3 font-semibold text-fg">
            Add a PDF, .txt or .md file
            <input type="file" accept=".pdf,application/pdf,.txt,.md,.markdown,text/plain,text/markdown" className="sr-only" onChange={(e) => (void onNotesFile(e.target.files?.[0]), (e.target.value = ""))} />
          </label>
          <span className="ml-auto">
            {notes.length.toLocaleString()}/{TEACHER_LIMITS.notes.toLocaleString()} characters
          </span>
        </div>
        {notesInfo && <p className="mt-2 text-xs font-semibold text-accent-strong">{notesInfo}</p>}
        <NotesFromAudio onText={(heading, text) => setNotes((n) => ((n ? `${n}\n\n` : "") + `# ${heading}\n${text}`).slice(0, TEACHER_LIMITS.notes))} />
      </Section>

      {!editing && (
        <fieldset className="space-y-2 rounded-2xl border border-border bg-card p-4 text-sm">
          <legend className="px-1 font-extrabold">Your consent</legend>
          <p className="text-xs text-muted">We keep a record of when you agreed. Students always see your AI labelled as an AI.</p>
          <div role="radiogroup" aria-label="Whose AI is this?" className="space-y-1.5">
            <p className="font-bold">Whose AI is this?</p>
            {(
              [
                ["self", "Mine: the photo, name and teaching are my own"],
                ["permission", "Someone else's, and I have their written permission"],
              ] as const
            ).map(([k, label]) => (
              <label key={k} className="flex items-start gap-3 rounded-xl p-1">
                <input type="radio" name="whose" checked={whose === k} onChange={() => setWhose(k)} className="mt-0.5 h-6 w-6 shrink-0 accent-[var(--accent)]" />
                <span>{label}</span>
              </label>
            ))}
            {whose === "permission" && (
              <label className="block pl-10 text-xs font-bold text-muted">
                Name of the person who gave permission
                <input value={permFrom} onChange={(e) => setPermFrom(e.target.value)} maxLength={80} className="mt-1 block min-h-11 w-full rounded-lg border border-border bg-surface px-3 text-sm text-fg" />
              </label>
            )}
          </div>
          {CONSENT_POINTS.map((point, i) => {
            const [head, ...rest] = point.split(": ");
            return (
              <label key={head} className="flex items-start gap-3 rounded-xl p-1">
                <input
                  type="checkbox"
                  checked={agreed[i]}
                  onChange={(e) => setAgreed((a) => a.map((x, j) => (j === i ? e.target.checked : x)))}
                  className="mt-0.5 h-6 w-6 shrink-0 accent-[var(--accent)]"
                />
                <span>
                  <b>{head}.</b> {rest.join(": ")}
                </span>
              </label>
            );
          })}
        </fieldset>
      )}

      {error && (
        <p role="alert" className="rounded-[var(--radius)] bg-danger-soft p-3 text-sm font-semibold text-danger">
          {error}
        </p>
      )}

      <button type="button" disabled={busy} onClick={() => void submit()} className="press flex min-h-14 w-full items-center justify-center gap-2 rounded-[var(--radius)] bg-accent-strong text-base font-extrabold text-on-accent shadow-[var(--shadow)] disabled:opacity-60">
        <SparkleIcon className="h-5 w-5" /> {busy ? "Saving…" : editing ? "Save changes" : "Create my AI teacher"}
      </button>
    </main>
  );
}
