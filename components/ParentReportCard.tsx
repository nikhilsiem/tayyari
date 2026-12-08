"use client";
// The weekly note for the batch's parents (lib/parent-report.ts): preview, edit, copy or send on WhatsApp.
import { useState } from "react";

export default function ParentReportCard({ id, editKey }: { id: string; editKey: string }) {
  const [week, setWeek] = useState<"last" | "this">("last");
  const [lang, setLang] = useState<"en" | "hi">("en");
  const [text, setText] = useState<string | null>(null);
  const [state, setState] = useState<"" | "loading" | "error" | "copied">("");

  const load = async (w = week, l = lang) => {
    setState("loading");
    const r = await fetch(`/api/teachers/${id}/parent-report?week=${w}&lang=${l}`, { headers: { "x-edit-key": editKey }, cache: "no-store" }).catch(() => null);
    if (!r?.ok) return setState("error");
    setText(((await r.json()) as { text: string }).text);
    setState("");
  };
  const copy = async () => {
    if (!text) return;
    await navigator.clipboard.writeText(text).catch(() => {});
    setState("copied");
  };

  return (
    <section className="card space-y-3 p-4" aria-labelledby="parent-report">
      <div>
        <h2 id="parent-report" className="font-extrabold">Weekly note for parents</h2>
        <p className="text-sm text-muted">What your batch worked on, where they need practice, and your checks. About the batch only: no child&apos;s name or messages. Read it, change anything, then send it to your parents&apos; group.</p>
      </div>
      <div className="flex flex-wrap gap-2">
        {(["last", "this"] as const).map((w) => (
          <button
            key={w}
            type="button"
            aria-pressed={week === w && text !== null}
            onClick={() => (setWeek(w), void load(w, lang))}
            className={`press min-h-11 rounded-full px-4 text-sm font-bold ${week === w && text !== null ? "bg-accent text-on-accent" : "border border-border"}`}
          >
            {w === "last" ? "Last week" : "This week so far"}
          </button>
        ))}
      </div>
      <div className="flex gap-2 text-sm" role="radiogroup" aria-label="Language of the note">
        {(["en", "hi"] as const).map((l) => (
          <button
            key={l}
            type="button"
            role="radio"
            aria-checked={lang === l}
            onClick={() => (setLang(l), text !== null && void load(week, l))}
            className={`press min-h-11 rounded-full px-4 font-bold ${lang === l ? "bg-accent-soft text-accent-strong ring-1 ring-accent" : "border border-border"}`}
          >
            {l === "en" ? "English" : "हिन्दी"}
          </button>
        ))}
      </div>
      {state === "loading" && <p className="text-sm text-muted">Writing the note…</p>}
      {state === "error" && <p role="alert" className="text-sm text-danger">The note could not be made right now. Try again.</p>}
      {text !== null && (
        <>
          <textarea aria-label="The note for parents" value={text} onChange={(e) => (setText(e.target.value), setState(""))} rows={12} className="w-full rounded-[var(--radius-sm)] border border-border bg-card p-2 text-sm" />
          <div className="flex flex-wrap gap-2">
            <a href={`https://wa.me/?text=${encodeURIComponent(text)}`} target="_blank" rel="noreferrer" className="press inline-flex min-h-11 items-center rounded-full bg-success px-4 text-sm font-bold text-white">
              Send on WhatsApp
            </a>
            <button type="button" onClick={() => void copy()} className="press min-h-11 rounded-full border border-border px-4 text-sm font-bold">
              {state === "copied" ? "Copied" : "Copy"}
            </button>
          </div>
        </>
      )}
    </section>
  );
}
