"use client";
import Link from "next/link";
import { useMemo, useState } from "react";
import type { Question, Subject } from "@/lib/types";
import type { PracticeQuestion } from "@/lib/ui/content";
import { t, type DictKey } from "@/lib/ui/i18n";
import { usePrefs } from "@/lib/ui/prefs";
import ExamPicker from "./ExamPicker";
import Markdown from "./Markdown";
import TopBar from "./TopBar";

const SUBJECTS: Subject[] = ["physics", "chemistry", "maths", "biology"];
const LEVELS: { v: 1 | 2 | 3; key: DictKey }[] = [
  { v: 1, key: "easy" },
  { v: 2, key: "medium" },
  { v: 3, key: "hard" },
];
const LETTERS = ["A", "B", "C", "D", "E", "F"];

/** Index of the correct option for an MCQ answer given as a letter, 1-based number or option text. */
function correctIndex(q: Question): number {
  const a = q.answer.trim().replace(/^\(?([A-Fa-f])\)?\.?$/, "$1");
  if (/^[A-Fa-f]$/.test(a)) return a.toUpperCase().charCodeAt(0) - 65;
  if (/^[1-6]$/.test(a) && (q.options?.length ?? 0) >= Number(a)) return Number(a) - 1;
  return q.options?.findIndex((o) => o.trim() === a) ?? -1;
}

function numericMatch(given: string, answer: string, tolerance?: number): boolean {
  const g = parseFloat(given.replace(/[, ]/g, ""));
  const a = parseFloat(answer.replace(/[, ]/g, ""));
  if (Number.isNaN(g) || Number.isNaN(a)) return given.trim().toLowerCase() === answer.trim().toLowerCase();
  const tol = tolerance && tolerance > 0 ? tolerance : Math.max(1e-9, Math.abs(a) * 0.005);
  return Math.abs(g - a) <= tol;
}

function Chip({ on, onClick, children }: { on: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={onClick}
      className={`min-h-10 shrink-0 rounded-full border px-3.5 text-sm font-semibold ${
        on ? "border-accent-strong bg-accent-strong text-on-accent" : "border-border bg-card"
      }`}
    >
      {children}
    </button>
  );
}

export default function PracticeClient({ questions }: { questions: PracticeQuestion[] | null }) {
  const { lang, exam, setLang, setExam } = usePrefs();
  const [subject, setSubject] = useState<Subject | "all">("all");
  const [level, setLevel] = useState<0 | 1 | 2 | 3>(0);
  const [idx, setIdx] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [numeric, setNumeric] = useState("");
  const [checked, setChecked] = useState(false);
  const [showSol, setShowSol] = useState(false);

  const list = useMemo(
    () =>
      (questions ?? []).filter(
        (q) =>
          (exam === "school" || q.exam?.includes(exam)) &&
          (subject === "all" || q.subject === subject) &&
          (level === 0 || q.difficulty === level),
      ),
    [questions, exam, subject, level],
  );
  const reset = () => {
    setPicked(null);
    setNumeric("");
    setChecked(false);
    setShowSol(false);
  };
  const go = (i: number) => {
    setIdx(i);
    reset();
  };
  const q = list[Math.min(idx, Math.max(0, list.length - 1))];
  const ci = q?.type === "mcq" ? correctIndex(q) : -1;
  const isRight = q ? (q.type === "mcq" ? picked === ci : numericMatch(numeric, q.answer, q.tolerance)) : false;
  const answerLabel = q ? (q.type === "mcq" && ci >= 0 ? `${LETTERS[ci]}. ${q.options?.[ci] ?? ""}` : q.answer) : "";

  const explainHref = q
    ? "/?q=" +
      encodeURIComponent(
        [q.question, ...(q.options ?? []).map((o, i) => `(${LETTERS[i]}) ${o}`), "", `Answer: ${answerLabel}`].join("\n"),
      )
    : "/";

  return (
    <div className="min-h-dvh">
      <TopBar lang={lang} onLang={setLang} />
      <main className="mx-auto max-w-3xl px-4 pb-16 pt-4">
        <h1 className="text-2xl font-extrabold">{t(lang, "practice")}</h1>

        <div className="mt-3 space-y-3">
          <ExamPicker lang={lang} exam={exam} onExam={(e) => (setExam(e), go(0))} />
          <div className="flex flex-wrap gap-2" aria-label={t(lang, "subject")}>
            <Chip on={subject === "all"} onClick={() => (setSubject("all"), go(0))}>{t(lang, "all")}</Chip>
            {SUBJECTS.map((s) => (
              <Chip key={s} on={subject === s} onClick={() => (setSubject(s), go(0))}>
                {t(lang, s)}
              </Chip>
            ))}
          </div>
          <div className="flex flex-wrap gap-2" aria-label={t(lang, "difficulty")}>
            <Chip on={level === 0} onClick={() => (setLevel(0), go(0))}>{t(lang, "all")}</Chip>
            {LEVELS.map((l) => (
              <Chip key={l.v} on={level === l.v} onClick={() => (setLevel(l.v), go(0))}>
                {t(lang, l.key)}
              </Chip>
            ))}
          </div>
        </div>

        {!questions || questions.length === 0 ? (
          <div className="card mt-6 p-6 text-center">
            <img src="/avatar/vigya.svg" alt="" className="mx-auto h-24 w-24 rounded-3xl object-cover object-[50%_35%]" />
            <p className="mt-3 font-semibold">{t(lang, "contentSoon")}</p>
            <Link href="/" className="mt-4 inline-flex min-h-11 items-center rounded-full bg-accent-strong px-5 font-bold text-on-accent">
              {t(lang, "ask")} Vigya
            </Link>
          </div>
        ) : !q ? (
          <div className="card mt-6 p-6 text-center text-muted">{t(lang, "noMatch")}</div>
        ) : (
          <article className="card mt-5 p-4 sm:p-5">
            <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-muted">
              <span>{t(lang, "questionOf", { i: Math.min(idx, list.length - 1) + 1, n: list.length })}</span>
              <span aria-hidden>·</span>
              <span>{t(lang, q.subject)}</span>
              <span aria-hidden>·</span>
              <span>{q.topic}</span>
              <span className="ml-auto rounded-full bg-surface-2 px-2 py-0.5">{t(lang, LEVELS[q.difficulty - 1]?.key ?? "medium")}</span>
            </div>
            <div className="mt-3 text-[1.02rem]">
              <Markdown text={q.question} />
            </div>

            {q.type === "mcq" && q.options ? (
              <div className="mt-4 flex flex-col gap-2" role="radiogroup">
                {q.options.map((o, i) => {
                  const state = checked ? (i === ci ? "right" : i === picked ? "wrong" : "") : picked === i ? "picked" : "";
                  return (
                    <button
                      key={i}
                      type="button"
                      role="radio"
                      aria-checked={picked === i}
                      disabled={checked}
                      onClick={() => setPicked(i)}
                      className={`flex min-h-12 items-start gap-3 rounded-2xl border-2 px-3 py-2.5 text-left ${
                        state === "right"
                          ? "border-success bg-success/10"
                          : state === "wrong"
                            ? "border-danger bg-danger/10"
                            : state === "picked"
                              ? "border-accent-2 bg-surface-2"
                              : "border-border"
                      }`}
                    >
                      <span className="mt-0.5 inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-surface-2 text-sm font-bold">
                        {LETTERS[i]}
                      </span>
                      <span className="min-w-0 flex-1">
                        <Markdown text={o} />
                      </span>
                    </button>
                  );
                })}
              </div>
            ) : (
              <label className="mt-4 block text-sm font-semibold">
                {t(lang, "yourAnswer")}
                <input
                  inputMode="decimal"
                  value={numeric}
                  disabled={checked}
                  onChange={(e) => setNumeric(e.target.value)}
                  className="mt-1 block min-h-12 w-full max-w-xs rounded-xl border border-border bg-bg px-3 text-base"
                />
              </label>
            )}

            {checked && (
              <div role="status" className={`mt-3 font-bold ${isRight ? "text-success" : "text-danger"}`}>
                {isRight ? t(lang, "correct") : <Markdown text={t(lang, "incorrect", { a: answerLabel })} />}
              </div>
            )}

            <div className="mt-4 flex flex-wrap gap-2">
              {!checked && (
                <button
                  type="button"
                  disabled={q.type === "mcq" ? picked === null : !numeric.trim()}
                  onClick={() => (setChecked(true), setShowSol(true))}
                  className="min-h-12 rounded-2xl bg-accent-strong px-5 font-bold text-on-accent disabled:opacity-45"
                >
                  {t(lang, "check")}
                </button>
              )}
              <button type="button" onClick={() => setShowSol((v) => !v)} className="min-h-12 rounded-2xl border border-border bg-card px-4 font-semibold">
                {showSol ? t(lang, "hideSolution") : t(lang, "showSolution")}
              </button>
              <Link href={explainHref} className="inline-flex min-h-12 items-center rounded-2xl border-2 border-accent-2 px-4 font-semibold text-accent-2">
                {t(lang, "explain")}
              </Link>
            </div>

            {showSol && (
              <div className="mt-4 rounded-2xl bg-surface-2 p-4">
                <Markdown text={q.solution} />
              </div>
            )}

            <div className="mt-5 flex justify-between gap-2">
              <button type="button" disabled={idx <= 0} onClick={() => go(idx - 1)} className="min-h-12 rounded-2xl border border-border px-4 font-semibold disabled:opacity-40">
                ← {t(lang, "prev")}
              </button>
              <button type="button" disabled={idx >= list.length - 1} onClick={() => go(idx + 1)} className="min-h-12 rounded-2xl border border-border px-4 font-semibold disabled:opacity-40">
                {t(lang, "next")} →
              </button>
            </div>
          </article>
        )}
      </main>
    </div>
  );
}
