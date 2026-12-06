"use client";
// "Report this answer": a flag button under each Vigya answer. The student picks what was wrong and
// the question and answer go to the teacher team and, for a created teacher, to that teacher's dashboard (POST /api/feedback).
import { useState } from "react";
import type { LanguageCode } from "@/lib/types";
import { tp } from "@/lib/ui/i18n-pilot";
import { studentHeaders } from "@/lib/client/simli";
import Sheet from "./Sheet";

const REASONS = [
  ["wrong", "rWrong"],
  ["language", "rLanguage"],
  ["unclear", "rUnclear"],
  ["other", "rOther"],
] as const;

export default function ReportAnswer({
  lang,
  messageId,
  question,
  answer,
  mode,
}: {
  lang: LanguageCode;
  messageId: string;
  question: string;
  answer: string;
  mode: "text" | "voice";
}) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState<string>("wrong");
  const [sending, setSending] = useState(false);

  const send = async () => {
    setSending(true);
    try {
      const res = await fetch("/api/feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json", ...studentHeaders() },
        body: JSON.stringify({ rating: -1, reason, messageId, question, answer, language: lang, mode }),
      });
      if (res.status === 401) return void window.location.assign("/join");
    } catch {
      /* offline: nothing to do, the student can try again */
    }
    setSending(false);
    setOpen(false);
    window.dispatchEvent(new CustomEvent("tayyari:toast", { detail: tp(lang, "thanks") }));
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label={tp(lang, "report")}
        title={tp(lang, "report")}
        className="press inline-flex h-11 min-w-11 items-center justify-center rounded-full hover:bg-surface-2 hover:text-fg"
      >
        <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M5 21V4m0 0h11l-2 4 2 4H5" />
        </svg>
      </button>
      <Sheet
        open={open}
        onClose={() => setOpen(false)}
        title={tp(lang, "reportTitle")}
        closeLabel={tp(lang, "cancel")}
        footer={
          <button type="button" onClick={send} disabled={sending} className="press min-h-12 w-full rounded-full bg-accent px-5 font-bold text-on-accent disabled:opacity-60">
            {tp(lang, "send")}
          </button>
        }
      >
        <div role="radiogroup" className="grid gap-2">
          {REASONS.map(([id, key]) => (
            <button
              key={id}
              type="button"
              role="radio"
              aria-checked={reason === id}
              onClick={() => setReason(id)}
              className={`press min-h-12 rounded-2xl border px-4 text-left font-semibold ${reason === id ? "border-accent-2 bg-surface-2 text-accent-2" : "border-border bg-card"}`}
            >
              {tp(lang, key)}
            </button>
          ))}
        </div>
      </Sheet>
    </>
  );
}
