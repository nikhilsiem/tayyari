"use client";
// First-run sheet: name, class, exam, age gate with guardian consent (India DPDP Act, 2023:
// verifiable parental consent is required for under-18s). The MVP keeps everything on-device.
import Link from "next/link";
import { useState } from "react";
import { LANGUAGES, type Exam, type LanguageCode } from "@/lib/types";
import { t } from "@/lib/ui/i18n";
import type { Profile } from "@/lib/ui/prefs";
import ExamPicker from "./ExamPicker";

const CLASSES = ["9", "10", "11", "12", "dropper"] as const;

export default function Onboarding({
  lang,
  initialExam,
  onDone,
  onLang,
}: {
  lang: LanguageCode;
  onLang: (l: LanguageCode) => void;
  initialExam: Exam;
  onDone: (p: Profile) => void;
}) {
  const [name, setName] = useState("");
  const [klass, setKlass] = useState<string>("11");
  const [exam, setExam] = useState<Exam>(initialExam);
  const [under18, setUnder18] = useState(false);
  const [guardian, setGuardian] = useState(false);
  const [agree, setAgree] = useState(false);
  const ok = agree && (!under18 || guardian);

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/45 sm:items-center" role="dialog" aria-modal="true" aria-labelledby="ob-title">
      <form
        className="card max-h-[92dvh] w-full max-w-md overflow-y-auto rounded-b-none p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] sm:rounded-b-[1.25rem]"
        onSubmit={(e) => {
          e.preventDefault();
          if (!ok) return;
          onDone({ name: name.trim(), klass, exam, under18, guardianConsent: under18 && guardian, consentAt: new Date().toISOString() });
        }}
      >
        <div className="flex items-center gap-3">
          <img src="/avatar/vigya.svg" alt="" width={56} height={70} className="h-14 w-14 rounded-2xl object-cover object-[50%_35%]" />
          <div>
            <h2 id="ob-title" className="text-xl font-extrabold">{t(lang, "welcome")}</h2>
            <p className="text-sm text-muted">{t(lang, "welcomeBody")}</p>
          </div>
        </div>

        <div className="mt-4 flex gap-2 overflow-x-auto pb-1 no-scrollbar" role="radiogroup" aria-label={t(lang, "language")}>
          {LANGUAGES.map((l) => (
            <button
              key={l.code}
              type="button"
              role="radio"
              aria-checked={lang === l.code}
              lang={l.code.slice(0, 2)}
              onClick={() => onLang(l.code)}
              className={`min-h-10 shrink-0 rounded-full border px-3 text-sm font-semibold ${
                lang === l.code ? "border-accent-strong bg-accent-strong text-on-accent" : "border-border bg-bg"
              }`}
            >
              {l.native}
            </button>
          ))}
        </div>

        <label className="mt-4 block text-sm font-semibold">
          {t(lang, "name")}
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            autoComplete="given-name"
            maxLength={40}
            className="mt-1 block min-h-12 w-full rounded-xl border border-border bg-bg px-3 text-base"
          />
        </label>

        <fieldset className="mt-4">
          <legend className="text-sm font-semibold">{t(lang, "klass")}</legend>
          <div className="mt-1 flex flex-wrap gap-2">
            {CLASSES.map((c) => (
              <button
                key={c}
                type="button"
                aria-pressed={klass === c}
                onClick={() => setKlass(c)}
                className={`min-h-11 min-w-12 rounded-xl border px-3 text-sm font-bold ${
                  klass === c ? "border-accent-2 bg-accent-2 text-white dark:text-[#06201c]" : "border-border bg-bg"
                }`}
              >
                {c === "dropper" ? t(lang, "klassDropper") : c}
              </button>
            ))}
          </div>
        </fieldset>

        <div className="mt-4">
          <div className="text-sm font-semibold">{t(lang, "exam")}</div>
          <div className="mt-1">
            <ExamPicker lang={lang} exam={exam} onExam={setExam} />
          </div>
        </div>

        <div className="mt-5 space-y-3 rounded-2xl bg-surface-2 p-4 text-sm">
          <p>{t(lang, "dataNote")}</p>
          <p>{t(lang, "voiceNote")}</p>
          <Link href="/privacy" className="inline-block font-semibold text-accent-2 underline" target="_blank">
            {t(lang, "readPrivacy")}
          </Link>
        </div>

        <label className="mt-4 flex min-h-11 items-start gap-3 text-sm">
          <input type="checkbox" className="mt-0.5 h-6 w-6 shrink-0 accent-[var(--accent-2)]" checked={under18} onChange={(e) => setUnder18(e.target.checked)} />
          <span className="font-semibold">{t(lang, "under18")}</span>
        </label>
        {under18 && (
          <label className="mt-2 flex min-h-11 items-start gap-3 rounded-xl border-2 border-accent p-3 text-sm">
            <input type="checkbox" required className="mt-0.5 h-6 w-6 shrink-0 accent-[var(--accent-2)]" checked={guardian} onChange={(e) => setGuardian(e.target.checked)} />
            <span>{t(lang, "guardianConsent")}</span>
          </label>
        )}
        <label className="mt-2 flex min-h-11 items-start gap-3 text-sm">
          <input type="checkbox" required className="mt-0.5 h-6 w-6 shrink-0 accent-[var(--accent-2)]" checked={agree} onChange={(e) => setAgree(e.target.checked)} />
          <span>{t(lang, "agree")}</span>
        </label>

        <button
          type="submit"
          disabled={!ok}
          className="mt-5 min-h-12 w-full rounded-2xl bg-accent-strong text-base font-bold text-on-accent disabled:opacity-45"
        >
          {t(lang, "start")}
        </button>
      </form>
    </div>
  );
}
