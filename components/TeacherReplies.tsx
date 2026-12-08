"use client";
// The real teacher's replies and corrections to this student's questions (from the twin's inbox), until dismissed.
import { useEffect, useState } from "react";
import type { LanguageCode } from "@/lib/types";
import { studentHeaders } from "@/lib/client/simli";
import { tw } from "@/lib/ui/i18n-twin";
import Markdown from "./Markdown";
import TeacherFace from "./TeacherFace";
import type { Teacher } from "@/lib/teachers";

interface Reply {
  id: string;
  question: string;
  reply: string;
  kind: "reply" | "correction" | "checked";
  at: string;
}

export default function TeacherReplies({ lang, teacherId, teacherName, teacher, enabled }: { lang: LanguageCode; teacherId: string; teacherName: string; teacher: Pick<Teacher, "name" | "portrait" | "noPortrait">; enabled: boolean }) {
  const [replies, setReplies] = useState<Reply[]>([]);
  useEffect(() => {
    if (!enabled) return setReplies([]);
    let live = true;
    const load = () =>
      fetch(`/api/teachers/${teacherId}/replies?unseen=1`, { headers: studentHeaders(), cache: "no-store" })
        .then((r) => (r.ok ? (r.json() as Promise<{ replies: Reply[] }>) : { replies: [] }))
        .then((j) => live && setReplies(j.replies))
        .catch(() => {});
    void load();
    const t = setInterval(load, 60_000);
    // A student who switches back to the app sees a checked answer at once, not up to a minute later.
    const back = () => document.visibilityState === "visible" && void load();
    document.addEventListener("visibilitychange", back);
    window.addEventListener("focus", back);
    return () => {
      live = false;
      clearInterval(t);
      document.removeEventListener("visibilitychange", back);
      window.removeEventListener("focus", back);
    };
  }, [teacherId, enabled]);
  if (!replies.length) return null;
  const seen = (id: string) => {
    setReplies((r) => r.filter((x) => x.id !== id));
    void fetch(`/api/teachers/${teacherId}/replies`, { method: "POST", headers: { "Content-Type": "application/json", ...studentHeaders() }, body: JSON.stringify({ id }) }).catch(() => {});
  };
  return (
    <section className="space-y-2" aria-live="polite">
      {replies.map((r) => (
        <article key={r.id} className="fade-up rounded-[var(--radius)] border-2 border-success/40 bg-card p-3 shadow-[var(--shadow-sm)]">
          <div className="flex items-center gap-2">
            <TeacherFace t={teacher} className="h-8 w-8 rounded-full object-cover object-[50%_28%]" />
            <h2 className="text-sm font-extrabold">{tw(lang, r.kind === "correction" ? "correctionTitle" : r.kind === "checked" ? "checkedTitle" : "replyTitle", teacherName)}</h2>
          </div>
          <p className="mt-2 text-xs text-muted">
            <span className="font-bold">{tw(lang, "youAsked")}:</span> {r.question}
          </p>
          <div className="mt-1.5 text-[0.95rem]">
            <Markdown text={r.reply} />
          </div>
          <button type="button" onClick={() => seen(r.id)} className="press mt-2 min-h-10 rounded-full border border-border px-4 text-xs font-bold">
            {tw(lang, "gotIt")}
          </button>
        </article>
      ))}
    </section>
  );
}
