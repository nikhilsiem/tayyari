"use client";
// Students choose who they study with: Vigya, teachers they opened by link, listed teachers, and their own.
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import AppShell from "./AppShell";
import { CheckIcon, ChevronLeftIcon, PlusIcon } from "./icons";
import { TRACK_LABELS, TRACKS, voiceById, type Teacher, type TeacherTrack } from "@/lib/teachers";
import { fetchTeachers, ownedTeachers, useTeacher } from "@/lib/ui/teacher";
import TeacherFace from "./TeacherFace";

const SUBJECT_LABEL: Record<string, string> = { physics: "Physics", chemistry: "Chemistry", maths: "Maths", biology: "Biology" };

export function TeacherCard({ t, selected, owned, onPick }: { t: Teacher; selected: boolean; owned: boolean; onPick: () => void }) {
  return (
    <div className={`card flex h-full flex-wrap items-center gap-3 p-3 md:content-start md:p-4 ${selected ? "ring-2 ring-accent" : ""}`}>
      <TeacherFace t={t} alt="" size={64} className="h-16 w-16 shrink-0 rounded-full object-cover object-[50%_28%] ring-2 ring-border" />
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-1.5">
          <span className="truncate font-extrabold">{t.name}</span>
          <span className="shrink-0 rounded-full bg-highlight px-1.5 py-0.5 text-[0.65rem] font-extrabold text-[#1b2433]">AI</span>
          {(t.builtin || t.house) && <span className="rounded-full bg-accent-soft px-2 py-0.5 text-[0.65rem] font-bold text-accent-strong">Brightor</span>}
          {owned && <span className="rounded-full bg-surface-2 px-2 py-0.5 text-[0.65rem] font-bold text-muted">Yours</span>}
        </div>
        <p className="line-clamp-2 text-sm text-muted">{t.tagline}</p>
        <p className="mt-0.5 text-xs text-muted">
          {[...(t.tracks ?? []).map((k) => TRACK_LABELS[k]), ...t.subjects.map((s) => SUBJECT_LABEL[s] ?? s)].join(" · ")} · voice {voiceById(t.voiceId).label}
        </p>
      </div>
      <div className="flex shrink-0 flex-col items-end gap-1 md:basis-full md:flex-row-reverse md:items-center md:justify-start md:gap-2">
        <button type="button" onClick={onPick} aria-pressed={selected} className={`press inline-flex min-h-11 items-center gap-1 rounded-full px-4 text-sm font-extrabold ${selected ? "bg-accent-soft text-accent-strong" : "bg-accent text-white"}`}>
          {selected ? (
            <>
              <CheckIcon className="h-4 w-4" /> Studying
            </>
          ) : (
            "Study"
          )}
        </button>
        {owned && (
          <Link href={`/teach/${t.id}`} className="inline-flex min-h-11 items-center px-2 text-xs font-bold text-accent">
            Manage
          </Link>
        )}
      </div>
    </div>
  );
}

export default function TeachersScreen() {
  const router = useRouter();
  const { teacher, select } = useTeacher();
  const [list, setList] = useState<Teacher[] | null>(null);
  const [owned, setOwned] = useState<Record<string, string>>({});
  const [track, setTrack] = useState<TeacherTrack | null>(null);
  const shown = track ? list?.filter((t) => t.tracks?.includes(track)) : list;
  useEffect(() => {
    setOwned(ownedTeachers());
    void fetchTeachers()
      .then(setList)
      .catch(() => setList([]));
  }, []);

  return (
    <AppShell>
      <div className="scroll-area absolute inset-0">
        <main className="page-col page-wide space-y-3 px-4 pb-8 pt-[max(1rem,env(safe-area-inset-top))] md:pt-8">
          <div className="flex items-center gap-2">
            <Link href="/" className="press inline-flex h-11 w-11 items-center justify-center rounded-full border border-border bg-card" aria-label="Back">
              <ChevronLeftIcon className="h-5 w-5" />
            </Link>
            <h1 className="text-xl font-extrabold tracking-tight">Choose your teacher</h1>
          </div>
          <p className="text-sm text-muted">Every teacher here is an AI that answers by voice in your language. Your tutor can share a link that adds their AI teacher here.</p>
          {list === null && <p className="py-8 text-center text-sm text-muted">Loading teachers…</p>}
          {list && list.some((t) => t.tracks?.length) && (
            <div role="group" aria-label="Preparing for" className="flex flex-wrap gap-2">
              {[null, ...TRACKS].map((k) => (
                <button
                  key={k ?? "all"}
                  type="button"
                  aria-pressed={track === k}
                  onClick={() => setTrack(k)}
                  className={`press min-h-11 rounded-full px-4 text-sm font-extrabold ${track === k ? "bg-accent text-white" : "border border-border bg-card"}`}
                >
                  {k ? TRACK_LABELS[k] : "All"}
                </button>
              ))}
            </div>
          )}
          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {shown?.map((t) => (
            <TeacherCard
              key={t.id}
              t={t}
              selected={teacher.id === t.id}
              owned={!!owned[t.id]}
              onPick={() => {
                select(t);
                router.push("/");
              }}
            />
          ))}
          </div>
          <Link href="/teach/new" className="press flex min-h-16 items-center justify-center gap-2 rounded-[var(--radius)] border-2 border-dashed border-border-strong/50 text-sm font-extrabold">
            <PlusIcon className="h-5 w-5" /> I&apos;m a teacher: create my AI teacher
          </Link>
        </main>
      </div>
    </AppShell>
  );
}
