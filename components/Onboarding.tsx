"use client";
// First-run sheet: name, class, exam, age gate with guardian consent (India DPDP Act, 2023:
// verifiable parental consent is required for under-18s). The MVP keeps everything on-device.
import Link from "next/link";
import { useRef, useState } from "react";
import { LANGUAGES, type Exam, type LanguageCode } from "@/lib/types";
import { t } from "@/lib/ui/i18n";
import type { Profile } from "@/lib/ui/prefs";
import ExamPicker from "./ExamPicker";
import TeacherFace from "./TeacherFace";
import { useTeacher } from "@/lib/ui/teacher";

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
  // The student's teacher, not always Vigya: a tutor's students first see their tutor (photo, or initials without one).
  const { teacher } = useTeacher();
  const [name, setName] = useState("");
  const [klass, setKlass] = useState<string>("11");
  const [exam, setExam] = useState<Exam>(initialExam);
  const [under18, setUnder18] = useState(false);
  const [guardian, setGuardian] = useState(false);
  const [agree, setAgree] = useState(false);
  const ok = agree && (!under18 || guardian);
  // The button stays enabled: a silently disabled button gives no next step. On tap, say what is missing.
  const [missing, setMissing] = useState<"" | "needAgree" | "needGuardian">("");
  const agreeRef = useRef<HTMLInputElement>(null);
  const guardianRef = useRef<HTMLInputElement>(null);

  const pill = (on: boolean) =>
    `press min-h-12 shrink-0 rounded-xl border px-3.5 text-[0.95rem] font-semibold ${on ? "border-accent-strong bg-accent-strong text-on-accent" : "border-border-strong/40 bg-card hover:border-accent"}`;
  return (
    <div className="absolute inset-0 z-50 flex items-stretch justify-center bg-bg sm:items-center sm:p-4" role="dialog" aria-modal="true" aria-labelledby="ob-title">
      <div className="sheet-backdrop absolute inset-0 hidden bg-black/50 sm:block" aria-hidden />
      <form
        className="sheet relative flex w-full flex-col overflow-hidden bg-bg sm:max-h-[94%] sm:max-w-lg sm:rounded-[var(--radius-xl)] sm:bg-card sm:shadow-[var(--shadow-lg)]"
        onSubmit={(e) => {
          e.preventDefault();
          if (!ok) {
            const need = !agree ? "needAgree" : "needGuardian";
            setMissing(need);
            const el = need === "needAgree" ? agreeRef.current : guardianRef.current;
            el?.scrollIntoView({ block: "center", behavior: "smooth" });
            el?.focus({ preventScroll: true });
            return;
          }
          onDone({ name: name.trim(), klass, exam, under18, guardianConsent: under18 && guardian, consentAt: new Date().toISOString() });
        }}
      >
        <div className="scroll-area min-h-0 flex-1">
          <div className="px-5 pb-1 pt-[max(1.5rem,env(safe-area-inset-top))]">
            <div className="flex items-center gap-4">
              <TeacherFace t={teacher} src={teacher.builtin ? "/avatar/vigya-face.jpg" : teacher.portrait || undefined} size={64} className="h-16 w-16 shrink-0 rounded-full object-cover object-center ring-2 ring-accent/30 ring-offset-2 ring-offset-bg" />
              <div className="min-w-0">
                <h2 id="ob-title" className="text-[1.5rem] font-extrabold leading-tight">{t(lang, "welcome")}</h2>
                <p className="mt-1 text-[0.95rem] text-muted">{t(lang, "welcomeBody")}</p>
              </div>
            </div>
          </div>

          <div className="px-5 pb-4">
            <div className="mt-5 grid grid-cols-4 gap-2" role="radiogroup" aria-label={t(lang, "language")}>
              {LANGUAGES.map((l) => (
                <button key={l.code} type="button" role="radio" aria-checked={lang === l.code} lang={l.code.slice(0, 2)} onClick={() => onLang(l.code)} className={pill(lang === l.code) + " px-1"}>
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
                className="mt-1 block min-h-12 w-full rounded-[var(--radius-sm)] border border-border-strong/60 bg-card px-3 text-base font-normal"
              />
            </label>

            <fieldset className="mt-4">
              <legend className="text-sm font-semibold">{t(lang, "klass")}</legend>
              <div className="mt-1.5 flex flex-wrap gap-2">
                {CLASSES.map((c) => (
                  <button key={c} type="button" aria-pressed={klass === c} onClick={() => setKlass(c)} className={pill(klass === c) + " min-w-12"}>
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
              <Link href="/privacy" className="inline-flex min-h-11 items-center font-semibold text-accent underline" target="_blank">
                {t(lang, "readPrivacy")}
              </Link>
            </div>

            <label className="mt-3 flex min-h-11 items-start gap-3 text-sm">
              <input type="checkbox" className="mt-0.5 h-6 w-6 shrink-0 accent-[var(--accent)]" checked={under18} onChange={(e) => setUnder18(e.target.checked)} />
              <span className="font-semibold">{t(lang, "under18")}</span>
            </label>
            {under18 && (
              <label className="fade-up mt-2 flex min-h-11 items-start gap-3 rounded-xl border-2 border-accent bg-accent-soft p-3 text-sm">
                <input ref={guardianRef} type="checkbox" className="mt-0.5 h-6 w-6 shrink-0 accent-[var(--accent)]" checked={guardian} onChange={(e) => { setGuardian(e.target.checked); setMissing(""); }} />
                <span>{t(lang, "guardianConsent")}</span>
              </label>
            )}
            <label className={`mt-2 flex min-h-11 items-start gap-3 rounded-xl text-sm ${missing === "needAgree" ? "bg-danger-soft p-3 ring-2 ring-danger" : ""}`}>
              <input ref={agreeRef} type="checkbox" className="mt-0.5 h-6 w-6 shrink-0 accent-[var(--accent)]" checked={agree} onChange={(e) => { setAgree(e.target.checked); setMissing(""); }} />
              <span>{t(lang, "agree")}</span>
            </label>
          </div>
        </div>
        <div className="shrink-0 border-t border-border bg-bg px-5 pb-[max(1rem,env(safe-area-inset-bottom))] pt-3 sm:bg-card">
          {missing && (
            <p role="alert" className="mb-2 text-sm font-semibold text-danger">
              {t(lang, missing)}
            </p>
          )}
          <button type="submit" className="press min-h-14 w-full rounded-[var(--radius)] bg-accent-strong py-3.5 text-base font-bold text-on-accent">
            {t(lang, "start")}
          </button>
        </div>
      </form>
    </div>
  );
}
