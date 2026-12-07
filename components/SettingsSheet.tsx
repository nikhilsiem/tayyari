"use client";
import Link from "next/link";
import { useState } from "react";
import { LANGUAGES } from "@/lib/types";
import { clearHistory } from "@/lib/ui/history";
import { t } from "@/lib/ui/i18n";
import { ta } from "@/lib/ui/i18n-auth";
import type { Theme, usePrefs } from "@/lib/ui/prefs";
import { showToast } from "@/lib/ui/toast";
import ExamPicker from "./ExamPicker";
import { ChevronRightIcon, ShieldIcon, TrashIcon, UserIcon } from "./icons";
import Sheet from "./Sheet";

export const CLASSES = ["9", "10", "11", "12", "dropper"] as const;

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mt-5">
      <h3 className="mb-2 text-xs font-bold uppercase tracking-wider text-muted">{title}</h3>
      {children}
    </section>
  );
}

export default function SettingsSheet({ open, onClose, prefs }: { open: boolean; onClose: () => void; prefs: ReturnType<typeof usePrefs> }) {
  const { lang, exam, profile, readAloud, theme } = prefs;
  const [confirmClear, setConfirmClear] = useState(false);
  const pill = (on: boolean) =>
    `press min-h-11 rounded-full border px-3.5 text-sm font-semibold ${on ? "border-accent-strong bg-accent-strong text-on-accent" : "border-border bg-bg hover:border-accent"}`;

  return (
    <Sheet open={open} onClose={() => (setConfirmClear(false), onClose())} title={t(lang, "settings")} closeLabel={t(lang, "close")} size="tall">
      {profile && (
        <Section title={t(lang, "profileTitle")}>
          <div className="card p-4">
            <div className="flex items-center gap-3">
              <span className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-accent-2 text-lg font-extrabold text-on-accent-2" aria-hidden>
                {(profile.name || "?").slice(0, 1).toUpperCase()}
              </span>
              <label className="min-w-0 flex-1 text-sm font-semibold">
                {t(lang, "name")}
                <input
                  value={profile.name}
                  maxLength={40}
                  autoComplete="given-name"
                  onChange={(e) => prefs.setProfile({ ...profile, name: e.target.value })}
                  className="mt-1 block min-h-11 w-full rounded-xl border border-border bg-bg px-3 text-base font-normal"
                />
              </label>
            </div>
            <div className="mt-3 text-sm font-semibold">{t(lang, "klass")}</div>
            <div className="mt-1.5 flex flex-wrap gap-2">
              {CLASSES.map((c) => (
                <button key={c} type="button" aria-pressed={profile.klass === c} onClick={() => prefs.setProfile({ ...profile, klass: c })} className={pill(profile.klass === c)}>
                  {c === "dropper" ? t(lang, "klassDropper") : c}
                </button>
              ))}
            </div>
          </div>
        </Section>
      )}

      <Section title={t(lang, "exam")}>
        <ExamPicker lang={lang} exam={exam} onExam={prefs.setExam} />
      </Section>

      <Section title={t(lang, "language")}>
        <div className="grid grid-cols-2 gap-2 min-[400px]:grid-cols-3" role="radiogroup" aria-label={t(lang, "language")}>
          {LANGUAGES.map((l) => (
            <button key={l.code} type="button" role="radio" aria-checked={lang === l.code} lang={l.code.slice(0, 2)} onClick={() => prefs.setLang(l.code)} className={`${pill(lang === l.code)} rounded-2xl`}>
              {l.native}
            </button>
          ))}
        </div>
      </Section>

      <Section title={t(lang, "modeVoice")}>
        <label className="card flex min-h-14 cursor-pointer items-center gap-3 p-4">
          <span className="min-w-0 flex-1">
            <span className="block font-semibold">{t(lang, "readAloud")}</span>
            <span className="block text-sm text-muted">{t(lang, "readAloudHint")}</span>
          </span>
          <input type="checkbox" role="switch" checked={readAloud} onChange={(e) => prefs.setReadAloud(e.target.checked)} className="peer sr-only" />
          <span aria-hidden className="relative h-7 w-12 shrink-0 rounded-full bg-surface-3 transition-colors peer-checked:bg-accent-2 peer-focus-visible:outline peer-focus-visible:outline-3 peer-focus-visible:outline-[var(--ring)] after:absolute after:left-1 after:top-1 after:h-5 after:w-5 after:rounded-full after:bg-white after:shadow after:transition-transform peer-checked:after:translate-x-5" />
        </label>
      </Section>

      <Section title={t(lang, "appearance")}>
        <div className="inline-flex rounded-full bg-surface-2 p-1 ring-1 ring-border" role="radiogroup" aria-label={t(lang, "appearance")}>
          {(["system", "light", "dark"] as Theme[]).map((th) => (
            <button
              key={th}
              type="button"
              role="radio"
              aria-checked={theme === th}
              onClick={() => prefs.setTheme(th)}
              className={`press min-h-10 rounded-full px-4 text-sm font-bold ${theme === th ? "bg-card text-fg shadow-[var(--shadow)]" : "text-muted"}`}
            >
              {t(lang, th === "system" ? "themeSystem" : th === "light" ? "themeLight" : "themeDark")}
            </button>
          ))}
        </div>
      </Section>

      <Section title={t(lang, "yourData")}>
        <div className="card divide-y divide-border overflow-hidden p-0">
          {confirmClear ? (
            <div className="p-4" role="alertdialog" aria-label={t(lang, "clearHistory")}>
              <p className="text-sm">{t(lang, "clearHistoryQ")}</p>
              <div className="mt-3 flex gap-2">
                <button type="button" data-autofocus onClick={() => setConfirmClear(false)} className="press min-h-11 flex-1 rounded-xl border border-border font-semibold">
                  {t(lang, "cancel")}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    clearHistory();
                    setConfirmClear(false);
                    showToast(t(lang, "historyCleared"));
                  }}
                  className="press min-h-11 flex-1 rounded-xl bg-danger font-bold text-on-accent"
                >
                  {t(lang, "clearHistoryYes")}
                </button>
              </div>
            </div>
          ) : (
            <button type="button" onClick={() => setConfirmClear(true)} className="press flex min-h-14 w-full items-center gap-3 px-4 text-left font-semibold text-danger">
              <TrashIcon className="h-5 w-5" />
              <span className="flex-1">{t(lang, "clearHistory")}</span>
            </button>
          )}
          <Link href="/login" className="flex min-h-14 items-center gap-3 px-4 font-semibold">
            <UserIcon className="h-5 w-5 text-accent-2" />
            <span className="flex-1">{ta(lang, "account")}</span>
            <ChevronRightIcon className="h-5 w-5 text-muted" />
          </Link>
          <Link href="/privacy" className="flex min-h-14 items-center gap-3 px-4 font-semibold">
            <ShieldIcon className="h-5 w-5 text-accent-2" />
            <span className="flex-1">{t(lang, "readPrivacy")}</span>
            <ChevronRightIcon className="h-5 w-5 text-muted" />
          </Link>
        </div>
        <p className="mt-4 flex gap-3 rounded-2xl bg-surface-2 p-4 text-sm text-muted">
          <img src="/avatar/vigya-face.jpg" alt="" width={36} height={36} className="h-9 w-9 shrink-0 rounded-full object-cover object-center" />
          <span>{t(lang, "aboutVigya")}</span>
        </p>
      </Section>
    </Sheet>
  );
}
