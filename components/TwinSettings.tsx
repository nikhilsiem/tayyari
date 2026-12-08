"use client";
// On the teacher's page: "training wheels" for month 1 (docs/PILOT.md) and the trial.
//   When students see answers: after the teacher checks every one, only when the AI is unsure, or at once.
//   Hints first: a problem gets a hint, then steps; the full solution on request.
import { useState } from "react";
import { ANSWER_MODE_LABEL, ANSWER_MODES, type AnswerMode, type TeacherPlan } from "@/lib/teachers";

const day = (iso: string) => new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short" });

export default function TwinSettings({
  id,
  editKey,
  name,
  initial,
  plan,
}: {
  id: string;
  editKey: string;
  name: string;
  initial: { answerMode?: AnswerMode; hintsFirst?: boolean };
  plan?: TeacherPlan;
}) {
  const [mode, setMode] = useState<AnswerMode>(initial.answerMode ?? "send");
  const [hints, setHints] = useState(!!initial.hintsFirst);
  const [state, setState] = useState<"idle" | "saving" | "saved" | "error">("idle");

  const save = async (patch: { answerMode?: AnswerMode; hintsFirst?: boolean }) => {
    setState("saving");
    const r = await fetch(`/api/teachers/${id}/settings`, { method: "POST", headers: { "x-edit-key": editKey, "Content-Type": "application/json" }, body: JSON.stringify(patch) }).catch(() => null);
    setState(r?.ok ? "saved" : "error");
  };

  const trialLeft = plan?.plan === "trial" && plan.trialEndsAt ? Math.ceil((Date.parse(plan.trialEndsAt) - Date.now()) / 86_400_000) : null;
  return (
    <section className="card space-y-4 p-4" aria-labelledby="twin-settings">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="twin-settings" className="font-extrabold">
          How {name}&apos;s AI answers
        </h2>
        {trialLeft !== null && (
          <p className="rounded-full bg-highlight-soft px-3 py-1 text-xs font-bold">
            {trialLeft > 0 ? `Free trial: ${trialLeft} day${trialLeft === 1 ? "" : "s"} left (until ${day(plan!.trialEndsAt!)})` : "Free trial ended"}
          </p>
        )}
        {plan?.plan === "batch" && <p className="rounded-full bg-accent-2-soft px-3 py-1 text-xs font-bold text-success">Batch plan{plan.paidUntil ? `, paid until ${day(plan.paidUntil)}` : ""}</p>}
      </div>

      <fieldset>
        <legend className="mb-2 text-sm font-bold">When do students see an answer?</legend>
        <div className="grid gap-2 md:grid-cols-3">
          {ANSWER_MODES.map((m) => (
            <label key={m} className={`flex cursor-pointer gap-2 rounded-[var(--radius-sm)] border-2 p-3 ${mode === m ? "border-accent bg-surface-2" : "border-border"}`}>
              <input
                type="radio"
                name="answer-mode"
                className="mt-1"
                checked={mode === m}
                onChange={() => {
                  setMode(m);
                  void save({ answerMode: m });
                }}
              />
              <span>
                <span className="block text-sm font-bold">{ANSWER_MODE_LABEL[m].title}</span>
                <span className="block text-xs text-muted">{ANSWER_MODE_LABEL[m].note}</span>
              </span>
            </label>
          ))}
        </div>
        <p className="mt-2 text-xs text-muted">Waiting answers appear in your inbox below. Students are told the answer is with you; it reaches them as soon as you approve or correct it. In a voice call, they hear that it was sent to you.</p>
      </fieldset>

      <label className="flex cursor-pointer items-start gap-3">
        <input
          type="checkbox"
          className="mt-1 h-5 w-5"
          checked={hints}
          onChange={(e) => {
            setHints(e.target.checked);
            void save({ hintsFirst: e.target.checked });
          }}
        />
        <span>
          <span className="block text-sm font-bold">Hints first, so students don&apos;t just copy</span>
          <span className="block text-xs text-muted">For a problem, your AI gives a hint and the next step, and the full solution only when the student asks for it. Concept questions are answered in full.</span>
        </span>
      </label>
      <p aria-live="polite" className="min-h-4 text-xs font-semibold text-muted">
        {state === "saving" ? "Saving…" : state === "saved" ? "Saved." : state === "error" ? "Could not save. Try again." : ""}
      </p>
    </section>
  );
}
