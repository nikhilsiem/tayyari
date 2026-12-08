"use client";
// Under an answer: which of the teacher's notes it came from, or that the question went to the teacher to check
// (server headers X-Brightor-Grounding / X-Brightor-Sources, see app/api/chat/route.ts).
import type { HistoryItem } from "@/lib/types";
import { BookIcon } from "./icons";

/** Under an answer: which of the teacher's notes it came from, or that the question went to the teacher to check. */
export default function SourceLine({ g, teacherName, builtin, dark = false }: { g: NonNullable<HistoryItem["grounding"]>; teacherName: string; builtin: boolean; dark?: boolean }) {
  if (g.kind === "syllabus" && (builtin || !g.sources.length)) return null;
  const text =
    g.kind === "own"
      ? `From ${teacherName}'s notes${g.sources.length ? `: ${g.sources.join(" · ")}` : ""}`
      : g.kind === "check"
        ? `Not in the notes yet. Sent to ${teacherName} to check.`
        : g.kind === "held"
          ? `Waiting for ${teacherName} to check. The answer will appear on your home screen.`
        : `From the Brightor syllabus notes: ${g.sources.join(" · ")}`;
  const tone =
    g.kind === "own"
      ? dark ? "bg-white/12 text-[#7bd88f]" : "bg-accent-2-soft text-success"
      : g.kind === "check" || g.kind === "held"
        ? dark ? "bg-white/12 text-[#f5c542]" : "bg-highlight-soft text-fg"
        : dark ? "bg-white/12 text-white/80" : "bg-surface-2 text-muted";
  return (
    <p className={`mt-1.5 inline-flex max-w-full items-start gap-1.5 rounded-[var(--radius-sm)] px-2.5 py-1.5 text-xs font-semibold ${tone}`}>
      <BookIcon className="mt-px h-3.5 w-3.5 shrink-0" aria-hidden />
      <span className="min-w-0">{text}</span>
    </p>
  );
}
