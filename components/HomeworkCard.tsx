"use client";
// Home: homework from the selected teacher (mark done) and the topics this student keeps asking about.
// Data: /api/homework (lib/server/student-memory.ts); the student is this device's anonymous id.
import Link from "next/link";
import { useEffect, useState } from "react";
import { studentHeaders } from "@/lib/client/simli";
import { BookIcon, CheckIcon } from "./icons";

interface Data {
  teacherId: string;
  homework: { id: string; text: string }[];
  struggles: string[];
}

export default function HomeworkCard({ teacherId, teacherName }: { teacherId: string; teacherName: string }) {
  const [d, setD] = useState<Data | null>(null);
  const [done, setDone] = useState<string[]>([]);
  useEffect(() => {
    let live = true;
    fetch("/api/homework", { headers: studentHeaders(), cache: "no-store" })
      .then((r) => (r.ok ? (r.json() as Promise<Data>) : null))
      .then((x) => live && setD(x))
      .catch(() => {});
    return () => {
      live = false;
    };
  }, [teacherId]);
  if (!d || d.teacherId !== teacherId) return null;
  const hw = d.homework.filter((h) => !done.includes(h.id));
  if (!hw.length && !d.struggles.length) return null;

  const markDone = (id: string) => {
    setDone((x) => [...x, id]);
    void fetch("/api/homework", { method: "POST", headers: { "Content-Type": "application/json", ...studentHeaders() }, body: JSON.stringify({ id }) });
  };

  return (
    <section className="card mt-4 p-4" aria-label="Homework">
      {hw.map((h) => (
        <div key={h.id} className="flex items-start gap-3 border-b border-border pb-3 last:border-0 last:pb-0">
          <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-[var(--radius-sm)] bg-highlight-soft">
            <BookIcon className="h-5 w-5" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-bold text-muted">Homework from {teacherName}</p>
            <p className="text-[0.95rem] font-semibold">{h.text}</p>
          </div>
          <button type="button" onClick={() => markDone(h.id)} className="press inline-flex min-h-11 shrink-0 items-center gap-1 rounded-[var(--radius-sm)] border border-border-strong/50 px-3 text-sm font-bold">
            <CheckIcon className="h-4 w-4" /> Done
          </button>
        </div>
      ))}
      {d.struggles.length > 0 && (
        <div className={hw.length ? "mt-3" : ""}>
          <p className="text-sm font-bold">Practise again</p>
          <div className="mt-1.5 flex flex-wrap gap-2">
            {d.struggles.map((t) => (
              <Link key={t} href={`/chat?send=1&q=${encodeURIComponent(`Explain ${t} again, step by step, and then ask me one question on it.`)}`} className="press inline-flex min-h-11 items-center rounded-full border border-border-strong/40 px-3 text-sm font-semibold hover:border-accent">
                {t}
              </Link>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
