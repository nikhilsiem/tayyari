"use client";
// "Ask <teacher>" under an answer from a created teacher's AI: sends the question (and the AI's answer) to the real
// teacher's inbox. The reply comes back in TeacherReplies.
import { useState } from "react";
import type { LanguageCode } from "@/lib/types";
import { studentHeaders } from "@/lib/client/simli";
import { tw } from "@/lib/ui/i18n-twin";
import Sheet from "./Sheet";

export default function AskTeacher({ lang, teacherId, teacherName, question, answer }: { lang: LanguageCode; teacherId: string; teacherName: string; question: string; answer: string }) {
  const [open, setOpen] = useState(false);
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  if (!question.trim()) return null;
  const send = async () => {
    setSending(true);
    const r = await fetch(`/api/teachers/${teacherId}/ask`, {
      method: "POST",
      headers: { "Content-Type": "application/json", ...studentHeaders() },
      body: JSON.stringify({ question, answer, language: lang }),
    }).catch(() => null);
    setSending(false);
    setOpen(false);
    if (r?.ok) {
      setSent(true);
      window.dispatchEvent(new CustomEvent("tayyari:toast", { detail: tw(lang, "asked", teacherName) }));
    }
  };
  return (
    <>
      <button
        type="button"
        disabled={sent}
        onClick={() => setOpen(true)}
        className="press inline-flex min-h-11 items-center gap-1.5 rounded-full px-3 text-xs font-bold hover:bg-surface-2 hover:text-fg disabled:opacity-60"
      >
        <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z" />
          <path d="M12 8v4m0 3h.01" />
        </svg>
        {sent ? "✓" : tw(lang, "ask", teacherName)}
      </button>
      <Sheet
        open={open}
        onClose={() => setOpen(false)}
        title={tw(lang, "askTitle", teacherName)}
        closeLabel={tw(lang, "cancel")}
        footer={
          <button type="button" onClick={() => void send()} disabled={sending} className="press min-h-12 w-full rounded-full bg-accent px-5 font-bold text-on-accent disabled:opacity-60">
            {tw(lang, "askSend", teacherName)}
          </button>
        }
      >
        <p className="text-sm text-muted">{tw(lang, "askBody", teacherName)}</p>
        <p className="mt-3 rounded-2xl bg-surface-2 p-3 text-sm font-semibold">{question}</p>
      </Sheet>
    </>
  );
}
