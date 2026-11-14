"use client";
import Link from "next/link";
import { useMemo, useState } from "react";
import type { Question, Subject } from "@/lib/types";
import type { PracticeQuestion } from "@/lib/ui/content";
import { t, type DictKey } from "@/lib/ui/i18n";
import { usePrefs } from "@/lib/ui/prefs";
import { recordAttempt } from "@/lib/ui/progress";
import ExamPicker from "./ExamPicker";
import Markdown from "./Markdown";
import AppShell from "./AppShell";
import { ChevronRightIcon, SparkleIcon } from "./icons";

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
      className={`press min-h-10 shrink-0 rounded-full border px-3.5 text-sm font-semibold ${
        on ? "border-fg bg-fg text-bg" : "border-border bg-card hover:border-accent"
      }`}
    >
      {children}
    </button>
  );
}

export default function PracticeClient({ questions }: { questions: PracticeQuestion[] | null }) {
  const { lang, exam, setExam } = usePrefs();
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
    ? "/chat?q=" +
      encodeURIComponent(
        [
          q.question,
          ...(q.options ?? []).map((o, i) => `(${LETTERS[i]}) ${o}`),
          "",
          // An imported key may be wrong: ask Vigya to solve it herself and compare, instead of explaining a possibly wrong answer.
          q.trust === "community" ? `Answer key from a community source (may be wrong): ${answerLabel}. Solve it yourself step by step, then say whether the key is right.` : `Answer: ${answerLabel}`,
        ].join("\n"),
      )
    : "/";

  return (
    <AppShell>
      <div className="scroll-area absolute inset-0">
        <header className="glass sticky top-0 z-10 border-b border-border px-4 pb-3 pt-[max(0.75rem,env(safe-area-inset-top))]">
          <h1 className="page-col text-2xl font-extrabold tracking-tight">{t(lang, "practice")}</h1>
          <p className="page-col text-sm text-muted">{t(lang, "practiceSub")}</p>
        </header>
        <main className="page-col px-4 pb-10 pt-4">
          <div className="space-y-3">
            <ExamPicker lang={lang} exam={exam} onExam={(e) => (setExam(e), go(0))} />
            <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4" role="group" aria-label={t(lang, "subject")}>
              <Chip on={subject === "all"} onClick={() => (setSubject("all"), go(0))}>{t(lang, "all")}</Chip>
              {SUBJECTS.map((s) => (
                <Chip key={s} on={subject === s} onClick={() => (setSubject(s), go(0))}>
                  {t(lang, s)}
                </Chip>
              ))}
            </div>
            <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4" role="group" aria-label={t(lang, "difficulty")}>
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
              <img src="/avatar/vigya-face.jpg" alt="" className="mx-auto h-24 w-24 rounded-full object-cover object-center" />
              <p className="mt-3 font-semibold">{t(lang, "contentSoon")}</p>
              <Link href="/" className="press mt-4 inline-flex min-h-11 items-center rounded-full bg-accent-strong px-5 font-bold text-on-accent">
                {t(lang, "ask")} Vigya
              </Link>
            </div>
          ) : !q ? (
            <div className="card mt-6 p-6 text-center text-muted">{t(lang, "noMatch")}</div>
          ) : (
            <article className="card mt-5 p-4" key={q.id}>
              <div className="flex items-center gap-2 text-xs font-semibold text-muted">
                <span className="tabular-nums">{t(lang, "questionOf", { i: Math.min(idx, list.length - 1) + 1, n: list.length })}</span>
                <span className="ml-auto rounded-full bg-surface-2 px-2.5 py-1">{t(lang, LEVELS[q.difficulty - 1]?.key ?? "medium")}</span>
              </div>
              <div className="progress mt-2 !h-1.5" aria-hidden>
                <div style={{ width: `${((Math.min(idx, list.length - 1) + 1) / list.length) * 100}%` }} />
              </div>
              <div className="mt-3 text-xs font-bold uppercase tracking-wider text-accent-2">
                {t(lang, q.subject)} · <span className="normal-case tracking-normal">{q.topic}</span>
              </div>
              <div className="mt-1.5 text-[1.02rem]">
                <Markdown text={q.question} />
              </div>
              {q.trust === "community" && (
                <p className="mt-2 text-xs text-muted">
                  {t(lang, "pyqNote")}
                  {q.source && (
                    <>
                      {" "}
                      <a href={q.sourceUrl} target="_blank" rel="noreferrer" className="underline">
                        {q.source}
                      </a>
                    </>
                  )}
                </p>
              )}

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
                        className={`press flex min-h-12 items-start gap-3 rounded-2xl border-2 px-3 py-2.5 text-left ${
                          state === "right"
                            ? "border-success bg-success/10"
                            : state === "wrong"
                              ? "border-danger bg-danger/10"
                              : state === "picked"
                                ? "border-accent-2 bg-accent-2-soft"
                                : "border-border hover:border-accent-2/50"
                        }`}
                      >
                        <span
                          className={`mt-0.5 inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-sm font-bold ${
                            state === "picked" ? "bg-accent-2 text-on-accent-2" : "bg-surface-2"
                          }`}
                        >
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
                <div role="status" className={`fade-up mt-3 rounded-2xl px-3 py-2 font-bold ${isRight ? "bg-success/10 text-success" : "bg-danger/10 text-danger"}`}>
                  {isRight ? t(lang, "correct") : <Markdown text={t(lang, "incorrect", { a: answerLabel })} />}
                </div>
              )}

              <div className="mt-4 flex flex-wrap gap-2">
                {!checked && (
                  <button
                    type="button"
                    disabled={q.type === "mcq" ? picked === null : !numeric.trim()}
                    onClick={() => (setChecked(true), setShowSol(true), recordAttempt(isRight))}
                    className="press min-h-12 flex-1 rounded-2xl bg-accent-strong px-5 font-bold text-on-accent disabled:opacity-45"
                  >
                    {t(lang, "check")}
                  </button>
                )}
                {q.solution && (
                  <button type="button" onClick={() => setShowSol((v) => !v)} className="press min-h-12 rounded-2xl border border-border bg-card px-4 font-semibold">
                    {showSol ? t(lang, "hideSolution") : t(lang, "showSolution")}
                  </button>
                )}
              </div>

              {showSol && q.solution && (
                <div className="fade-up mt-4 rounded-2xl bg-surface-2 p-4">
                  <Markdown text={q.solution} />
                </div>
              )}
              {checked && !q.solution && <p className="mt-3 text-sm text-muted">{t(lang, "noSolution")}</p>}
              <Link href={explainHref} className="press mt-3 flex min-h-12 items-center gap-3 rounded-2xl border border-accent-2/40 bg-accent-2-soft px-3 font-semibold text-accent-2">
                <img src="/avatar/vigya-face.jpg" alt="" className="h-8 w-8 rounded-full object-cover object-center" />
                <span className="flex-1">{t(lang, "explain")}</span>
                <SparkleIcon className="h-4 w-4" />
              </Link>

              <div className="mt-5 flex justify-between gap-2">
                <button type="button" disabled={idx <= 0} onClick={() => go(idx - 1)} className="press min-h-12 rounded-2xl border border-border px-4 font-semibold disabled:opacity-40">
                  ← {t(lang, "prev")}
                </button>
                <button type="button" disabled={idx >= list.length - 1} onClick={() => go(idx + 1)} className="press inline-flex min-h-12 items-center gap-1 rounded-2xl bg-fg px-4 font-semibold text-bg disabled:opacity-40">
                  {t(lang, "next")} <ChevronRightIcon className="h-4 w-4" />
                </button>
              </div>
            </article>
          )}
        </main>
      </div>
    </AppShell>
  );
}
