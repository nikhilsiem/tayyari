"use client";
// /t/<id>: the page a teacher shares with their students. One tap selects the teacher and starts a call.
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { KeyboardIcon, PhoneIcon } from "./icons";
import { voiceById, type Teacher } from "@/lib/teachers";
import { rememberTeacher, selectTeacher } from "@/lib/ui/teacher";
import TeacherFace from "./TeacherFace";

const SUBJECT_LABEL: Record<string, string> = { physics: "Physics", chemistry: "Chemistry", maths: "Maths", biology: "Biology" };
const LANG_LABEL: Record<string, string> = { "en-IN": "English", "hi-IN": "Hindi", "ta-IN": "Tamil", "te-IN": "Telugu", "mr-IN": "Marathi", "bn-IN": "Bengali", "kn-IN": "Kannada" };
const ALL_LANGS = "English, Hindi, Tamil, Telugu, Marathi, Bengali and Kannada";
const speaks = (codes?: string[]) => {
  const names = (codes ?? []).map((c) => LANG_LABEL[c] ?? c);
  return names.length ? names.join(" and ").replace(/ and (?=.* and )/g, ", ") : ALL_LANGS;
};

export default function TeacherLanding({ teacher: t, joined: joinedAtLoad = true }: { teacher: Teacher; joined?: boolean }) {
  const router = useRouter();
  const [joined, setJoined] = useState(joinedAtLoad);
  const [code, setCode] = useState("");
  const [codeErr, setCodeErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const join = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setCodeErr(null);
    const r = await fetch(`/api/teachers/${t.id}/join`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ code }) }).catch(() => null);
    setBusy(false);
    if (r?.ok) setJoined(true);
    else setCodeErr(r?.status === 429 ? "Too many tries. Wait a minute and try again." : "That code is not right. Ask your teacher for the batch code.");
  };
  useEffect(() => rememberTeacher(t.id), [t.id]);
  const go = (path: string) => {
    selectTeacher(t);
    router.push(path);
  };
  return (
    <div className="scroll-area absolute inset-0">
      <main className="page-col page-wide flex min-h-full flex-col px-5 pb-10 pt-[max(1.5rem,env(safe-area-inset-top))] md:grid md:grid-cols-2 md:content-center md:items-center md:gap-x-12">
        <div className="relative mx-auto mt-4 w-full max-w-sm overflow-hidden rounded-[32px] shadow-[var(--shadow)] md:row-span-3 md:mt-0 md:max-w-md">
          <TeacherFace t={t} alt={t.name} className="aspect-[4/5] w-full object-cover object-[50%_28%]" />
          <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 to-transparent p-5 pt-16 text-white">
            <span className="rounded-full bg-white/20 px-2.5 py-1 text-[0.7rem] font-bold ">{t.house ? "AI tutor by Brightor" : `AI replica of ${t.name}`}</span>
            <h1 className="mt-2 text-3xl font-extrabold tracking-tight">{t.name}</h1>
            {t.tagline && <p className="mt-1 text-sm text-white/90">{t.tagline}</p>}
          </div>
        </div>
        <p className="mx-auto mt-4 max-w-sm text-center text-sm text-muted md:mx-0 md:mt-0 md:self-end md:text-left md:text-base">
          {t.subjects.map((s) => SUBJECT_LABEL[s] ?? s).join(" · ")} · speaks {speaks(t.languages)} · voice {voiceById(t.voiceId).label}
        </p>
        {!joined ? (
          <form onSubmit={join} className="mx-auto mt-6 grid w-full max-w-sm gap-3 md:mx-0 md:mt-5">
            <p className="text-sm font-semibold">{t.name}&apos;s AI is only for their batch. Enter the code your teacher gave you (once on this phone).</p>
            <label className="block">
              <span className="sr-only">Batch code</span>
              <input
                value={code}
                onChange={(e) => setCode(e.target.value.toUpperCase())}
                inputMode="text"
                autoCapitalize="characters"
                autoComplete="off"
                maxLength={8}
                placeholder="Batch code, e.g. K7P2QX"
                className="block min-h-14 w-full rounded-[var(--radius)] border border-border bg-card px-4 text-center font-mono text-xl font-bold tracking-[0.3em]"
              />
            </label>
            {codeErr && (
              <p role="alert" className="text-sm font-semibold text-redpen">
                {codeErr}
              </p>
            )}
            <button type="submit" disabled={busy || code.trim().length < 6} className="press min-h-14 rounded-[var(--radius)] bg-accent-strong text-base font-extrabold text-on-accent disabled:opacity-50">
              {busy ? "Checking…" : "Join the batch"}
            </button>
          </form>
        ) : (
        <div className="mx-auto mt-6 grid w-full max-w-sm gap-3 md:mx-0 md:mt-5">
          <button type="button" onClick={() => go("/live")} className="press flex min-h-14 items-center justify-center gap-2 rounded-[var(--radius)] bg-accent-strong text-base font-extrabold text-on-accent shadow-[var(--shadow)]">
            <PhoneIcon className="h-5 w-5" /> Talk to {t.name}
          </button>
          <button type="button" onClick={() => go("/chat")} className="press flex min-h-12 items-center justify-center gap-2 rounded-full border border-border bg-card font-bold">
            <KeyboardIcon className="h-5 w-5" /> Ask by typing or photo
          </button>
          {!t.batchOnly && (
            <button type="button" onClick={() => go("/")} className="min-h-11 text-sm font-bold text-accent-2">
              Open Brightor
            </button>
          )}
        </div>
        )}
        <p className="mx-auto mt-auto max-w-sm pt-8 text-center text-xs text-muted md:mx-0 md:mt-0 md:self-start md:pt-6 md:text-left">
          {t.house ? <>{t.name} is an original AI tutor made by Brightor. The photo is AI-generated: this person does not exist.</> : <>{t.name} on Brightor is an AI made with {t.name}&apos;s photo, notes and teaching style.</>} It can make mistakes: check important answers with your teacher.{" "}
          <Link href="/for-teachers" className="font-bold text-accent-2">
            Are you a teacher?
          </Link>
        </p>
      </main>
    </div>
  );
}
