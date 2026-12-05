"use client";
import type { Exam, LanguageCode } from "@/lib/types";
import { t, type DictKey } from "@/lib/ui/i18n";

const EXAMS: { id: Exam; key: DictKey }[] = [
  { id: "jee", key: "examJee" },
  { id: "neet", key: "examNeet" },
  { id: "school", key: "examSchool" },
];

export default function ExamPicker({ lang, exam, onExam }: { lang: LanguageCode; exam: Exam; onExam: (e: Exam) => void }) {
  return (
    <div role="radiogroup" aria-label={t(lang, "exam")} className="inline-flex rounded-full bg-surface-2 p-1 ring-1 ring-border">
      {EXAMS.map((e) => (
        <button
          key={e.id}
          type="button"
          role="radio"
          aria-checked={exam === e.id}
          onClick={() => onExam(e.id)}
          className={`press min-h-11 rounded-full px-4 text-sm font-bold ${
            exam === e.id ? "bg-accent-strong text-on-accent shadow-sm" : "text-muted hover:text-fg"
          }`}
        >
          {t(lang, e.key)}
        </button>
      ))}
    </div>
  );
}
