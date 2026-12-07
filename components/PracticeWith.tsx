"use client";
// Practice with the teacher's AI (role-play): a viva, a 5-question quiz, or "I explain, you check". Each starts the
// conversation with a scenario message; the AI keeps the role, in the teacher's style.
import { useState } from "react";
import type { LanguageCode } from "@/lib/types";
import { tw } from "@/lib/ui/i18n-twin";

const MODES = [
  ["viva", "vivaHint", "vivaMsg"],
  ["quiz", "quizHint", "quizMsg"],
  ["teachBack", "teachBackHint", "teachBackMsg"],
] as const;

export default function PracticeWith({ lang, teacherName, onStart }: { lang: LanguageCode; teacherName: string; onStart: (message: string) => void }) {
  const [mode, setMode] = useState<(typeof MODES)[number] | null>(null);
  const [topic, setTopic] = useState("");
  return (
    <section aria-labelledby="practise-with" className="mt-6">
      <h3 id="practise-with" className="mb-2 text-xs font-bold uppercase tracking-wider text-muted">
        {tw(lang, "practise", teacherName)}
      </h3>
      <div className="grid grid-cols-3 gap-2">
        {MODES.map((m) => (
          <button
            key={m[0]}
            type="button"
            aria-pressed={mode?.[0] === m[0]}
            onClick={() => setMode(mode?.[0] === m[0] ? null : m)}
            className={`press card flex min-h-16 flex-col items-start justify-center px-3 py-2 text-left ${mode?.[0] === m[0] ? "border-accent ring-2 ring-accent/30" : ""}`}
          >
            <span className="text-sm font-extrabold">{tw(lang, m[0])}</span>
            <span className="text-xs leading-tight text-muted">{tw(lang, m[1])}</span>
          </button>
        ))}
      </div>
      {mode && (
        <form
          className="mt-2 flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            if (topic.trim().length < 2) return;
            onStart(tw(lang, mode[2], teacherName, topic.trim()));
            setMode(null);
            setTopic("");
          }}
        >
          <label className="min-w-0 flex-1">
            <span className="sr-only">{tw(lang, "topic")}</span>
            <input autoFocus value={topic} onChange={(e) => setTopic(e.target.value)} maxLength={80} placeholder={tw(lang, "topicPh")} className="block min-h-12 w-full rounded-full border border-border bg-card px-4 text-[0.95rem]" />
          </label>
          <button type="submit" disabled={topic.trim().length < 2} className="press min-h-12 rounded-full bg-accent-strong px-5 font-bold text-on-accent disabled:opacity-50">
            {tw(lang, "start")}
          </button>
        </form>
      )}
    </section>
  );
}
