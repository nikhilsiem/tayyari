"use client";
// /teach/<id>: the teacher's own page: share link, edit, delete. Needs the edit key saved on the device that created it.
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import TeacherDashboard from "./TeacherDashboard";
import TeacherEditor, { type EditorInitial } from "./TeacherEditor";
import { CheckIcon, ChevronLeftIcon, CopyIcon, PhoneIcon, TrashIcon } from "./icons";
import { fetchTeacher, forgetTeacher, ownedTeachers, selectTeacher } from "@/lib/ui/teacher";

export default function TeacherManage({ id }: { id: string }) {
  const router = useRouter();
  const created = useSearchParams().get("created") === "1";
  const [key, setKey] = useState<string | null | undefined>(undefined);
  const [t, setT] = useState<EditorInitial | null>(null);
  const [editing, setEditing] = useState(false);
  const [copied, setCopied] = useState(false);
  const [origin, setOrigin] = useState("");

  useEffect(() => {
    setOrigin(window.location.origin);
    const k = ownedTeachers()[id] ?? null;
    setKey(k);
    void fetchTeacher(id, k ?? undefined).then((x) => setT(x));
  }, [id]);

  if (key === undefined) return null;
  if (!t)
    return (
      <main className="page-col px-4 py-10 text-center text-sm text-muted">
        {key ? "Loading…" : "This teacher can only be managed from the device that created it."}{" "}
        <Link href="/teachers" className="font-bold text-accent-2">
          All teachers
        </Link>
      </main>
    );
  if (editing && key) return <TeacherEditor initial={t} editKey={key} />;
  /** "Add a note" on an uncovered question: open the editor with a heading for it at the end of the notes. */
  const addNote = (q: string) => {
    setT((cur) => (cur ? { ...cur, notes: `${cur.notes ? `${cur.notes.trimEnd()}\n\n` : ""}# ${q.slice(0, 80)}\n` } : cur));
    setEditing(true);
  };

  const link = `${origin}/t/${id}`;
  const share = `Study with my AI teacher ${t.name} on Tayyari: ask any doubt by voice, in your language, any time. ${link}`;
  const copy = async () => {
    await navigator.clipboard?.writeText(link).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };
  const remove = async () => {
    if (!key || !confirm(`Delete ${t.name}? Students will no longer be able to study with this teacher.`)) return;
    const res = await fetch(`/api/teachers/${id}`, { method: "DELETE", headers: { "x-edit-key": key } });
    if (res.ok || res.status === 404) {
      forgetTeacher(id);
      router.push("/teachers");
    }
  };

  return (
    <main className="page-col space-y-4 px-4 pb-12 pt-[max(1rem,env(safe-area-inset-top))]">
      <div className="flex items-center gap-2">
        <Link href="/teachers" className="press inline-flex h-11 w-11 items-center justify-center rounded-full border border-border bg-card" aria-label="Back">
          <ChevronLeftIcon className="h-5 w-5" />
        </Link>
        <h1 className="text-xl font-extrabold tracking-tight">{t.name}</h1>
      </div>
      {created && <p className="rounded-2xl bg-[#dcfce7] p-3 text-sm font-semibold text-[#166534]">Your AI teacher is ready. Share the link below with your students.</p>}
      <div className="card flex items-center gap-4 p-4">
        <img src={t.portrait} alt="" className="h-20 w-20 rounded-2xl object-cover object-[50%_28%]" />
        <div className="min-w-0 flex-1">
          <p className="font-extrabold">{t.name}</p>
          <p className="text-sm text-muted">{t.tagline}</p>
          <p className="text-xs text-muted">{(t.notes?.length ?? t.notesChars ?? 0).toLocaleString()} characters of notes</p>
        </div>
      </div>
      <section className="card space-y-3 p-4">
        <h2 className="font-extrabold">Share with your students</h2>
        <div className="flex items-center gap-2 rounded-xl bg-surface-2 p-2 pl-3 text-sm">
          <span className="min-w-0 flex-1 truncate font-mono">{link}</span>
          <button type="button" onClick={() => void copy()} className="press inline-flex min-h-10 items-center gap-1 rounded-full bg-card px-3 text-xs font-bold">
            {copied ? <CheckIcon className="h-4 w-4" /> : <CopyIcon className="h-4 w-4" />} {copied ? "Copied" : "Copy"}
          </button>
        </div>
        <a href={`https://wa.me/?text=${encodeURIComponent(share)}`} target="_blank" rel="noopener noreferrer" className="press flex min-h-12 items-center justify-center rounded-full bg-[#25d366] font-extrabold text-[#06301a]">
          Share on WhatsApp
        </a>
      </section>
      {key && <TeacherDashboard id={id} editKey={key} onAddNote={addNote} />}
      <button
        type="button"
        onClick={() => {
          const { notes: _notes, ...pub } = t;
          selectTeacher({ ...pub, builtin: false, listed: !!t.listed } as Parameters<typeof selectTeacher>[0]);
          router.push("/live");
        }}
        className="press flex min-h-14 w-full items-center justify-center gap-2 rounded-full bg-[#0f3b37] font-extrabold text-white"
      >
        <PhoneIcon className="h-5 w-5" /> Try a call with {t.name}
      </button>
      {key && (
        <div className="grid grid-cols-2 gap-3">
          <button type="button" onClick={() => setEditing(true)} className="press min-h-12 rounded-full border border-border bg-card font-bold">
            Edit
          </button>
          <button type="button" onClick={() => void remove()} className="press inline-flex min-h-12 items-center justify-center gap-1 rounded-full border border-[#fecaca] bg-card font-bold text-[#b91c1c]">
            <TrashIcon className="h-4 w-4" /> Delete
          </button>
        </div>
      )}
    </main>
  );
}
