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

  const pill = (on: boolean) =>
    `press min-h-11 shrink-0 rounded-full border px-3.5 text-sm font-semibold ${on ? "border-accent-strong bg-accent-strong text-on-accent" : "border-border bg-bg hover:border-accent"}`;
  return (
    <div className="absolute inset-0 z-50 flex items-end justify-center sm:items-center sm:p-4" role="dialog" aria-modal="true" aria-labelledby="ob-title">
      <div className="sheet-backdrop absolute inset-0 bg-black/50" aria-hidden />
      <form
        className="sheet relative flex max-h-[94%] w-full flex-col overflow-hidden rounded-t-[28px] bg-card shadow-[var(--shadow-lg)] sm:rounded-[28px]"
        onSubmit={(e) => {
          e.preventDefault();
          if (!ok) return;
          onDone({ name: name.trim(), klass, exam, under18, guardianConsent: under18 && guardian, consentAt: new Date().toISOString() });
        }}
      >
        <div className="scroll-area min-h-0 flex-1">
          <div className="relative overflow-hidden bg-gradient-to-br from-[#f07a45] to-[#c2410c] px-5 pb-5 pt-6 text-white">
            <div className="absolute -right-10 -top-10 h-40 w-40 rounded-full bg-white/10" aria-hidden />
            <div className="absolute -bottom-16 right-16 h-32 w-32 rounded-full bg-[#0f766e]/40" aria-hidden />
            <div className="relative flex items-center gap-4">
              <img src="/avatar/vigya-face.jpg" alt="" width={72} height={72} className="h-[72px] w-[72px] shrink-0 rounded-full object-cover object-center ring-4 ring-white/30" />
              <div>
                <h2 id="ob-title" className="text-[1.4rem] font-extrabold leading-tight tracking-tight">{t(lang, "welcome")}</h2>
                <p className="mt-0.5 text-sm text-white/90">{t(lang, "welcomeBody")}</p>
              </div>
            </div>
          </div>

          <div className="px-5 pb-4">
            <div className="no-scrollbar -mx-5 mt-4 flex gap-2 overflow-x-auto px-5 pb-1" role="radiogroup" aria-label={t(lang, "language")}>
              {LANGUAGES.map((l) => (
                <button key={l.code} type="button" role="radio" aria-checked={lang === l.code} lang={l.code.slice(0, 2)} onClick={() => onLang(l.code)} className={pill(lang === l.code)}>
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
                className="mt-1 block min-h-12 w-full rounded-xl border border-border bg-bg px-3 text-base font-normal"
              />
            </label>

            <fieldset className="mt-4">
              <legend className="text-sm font-semibold">{t(lang, "klass")}</legend>
              <div className="mt-1.5 flex flex-wrap gap-2">
                {CLASSES.map((c) => (
                  <button key={c} type="button" aria-pressed={klass === c} onClick={() => setKlass(c)} className={pill(klass === c).replace("rounded-full", "rounded-xl") + " min-w-12"}>
                    {c === "dropper" ? t(lang, "klassDropper") : c}
                  </button>
                ))}
              </div>
            </fieldset>

            <div className="mt-4">
              <div className="text-sm font-semibold">{t(lang, "exam")}</div>
              <div className="mt-1.5">
                <ExamPicker lang={lang} exam={exam} onExam={setExam} />
              </div>
            </div>

            <div className="mt-5 space-y-2 rounded-2xl bg-surface-2 p-4 text-sm">
              <p>{t(lang, "dataNote")}</p>
              <p>{t(lang, "voiceNote")}</p>
              <Link href="/privacy" className="inline-flex min-h-11 items-center font-semibold text-accent-2 underline" target="_blank">
                {t(lang, "readPrivacy")}
              </Link>
            </div>

            <label className="mt-3 flex min-h-11 items-start gap-3 text-sm">
              <input type="checkbox" className="mt-0.5 h-6 w-6 shrink-0 accent-[var(--accent-2)]" checked={under18} onChange={(e) => setUnder18(e.target.checked)} />
              <span className="font-semibold">{t(lang, "under18")}</span>
            </label>
            {under18 && (
              <label className="fade-up mt-2 flex min-h-11 items-start gap-3 rounded-xl border-2 border-accent bg-accent-soft p-3 text-sm">
                <input type="checkbox" required className="mt-0.5 h-6 w-6 shrink-0 accent-[var(--accent-2)]" checked={guardian} onChange={(e) => setGuardian(e.target.checked)} />
                <span>{t(lang, "guardianConsent")}</span>
              </label>
            )}
            <label className="mt-2 flex min-h-11 items-start gap-3 text-sm">
              <input type="checkbox" required className="mt-0.5 h-6 w-6 shrink-0 accent-[var(--accent-2)]" checked={agree} onChange={(e) => setAgree(e.target.checked)} />
              <span>{t(lang, "agree")}</span>
            </label>
          </div>
        </div>
        <div className="shrink-0 border-t border-border px-5 pb-[max(1rem,env(safe-area-inset-bottom))] pt-3">
          <button type="submit" disabled={!ok} className="press min-h-13 w-full rounded-2xl bg-accent-strong py-3.5 text-base font-bold text-on-accent disabled:opacity-45">
            {t(lang, "start")}
          </button>
        </div>
      </form>
    </div>
  );
}
