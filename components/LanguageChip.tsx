"use client";
// The language Vigya answers in, always visible, one tap to change. (Replies also follow the language the
// student actually speaks or types, so this is the default, not a lock.)
import { useState } from "react";
import { LANGUAGES } from "@/lib/types";
import { t } from "@/lib/ui/i18n";
import { usePrefs } from "@/lib/ui/prefs";
import { GlobeIcon } from "./icons";
import Sheet from "./Sheet";

export default function LanguageChip({ tone = "light", className = "" }: { tone?: "light" | "dark"; className?: string }) {
  const { lang, setLang } = usePrefs();
  const [open, setOpen] = useState(false);
  const current = LANGUAGES.find((l) => l.code === lang) ?? LANGUAGES[0];
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-haspopup="dialog"
        aria-label={`${t(lang, "language")}: ${current.native}. ${t(lang, "changeLanguage")}`}
        className={`press inline-flex min-h-11 items-center gap-1.5 rounded-full border px-3.5 text-sm font-semibold ${
          tone === "dark" ? "call-pill border-transparent text-white" : "border-border bg-card shadow-[var(--shadow-sm)]"
        } ${className}`}
      >
        <GlobeIcon className="h-4 w-4" />
        <span lang={current.code.slice(0, 2)}>{current.native}</span>
      </button>
      <Sheet open={open} onClose={() => setOpen(false)} title={t(lang, "language")} closeLabel={t(lang, "close")}>
        <p className="mb-3 text-sm text-muted">{t(lang, "languageHint")}</p>
        <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-label={t(lang, "language")}>
          {LANGUAGES.map((l) => (
            <button
              key={l.code}
              type="button"
              role="radio"
              aria-checked={lang === l.code}
              lang={l.code.slice(0, 2)}
              onClick={() => (setLang(l.code), setOpen(false))}
              className={`press min-h-12 rounded-2xl border-2 px-2 text-[0.95rem] font-bold ${lang === l.code ? "border-accent-2 bg-accent-2-soft" : "border-border bg-card hover:border-accent-2/50"}`}
            >
              {l.native}
            </button>
          ))}
        </div>
      </Sheet>
    </>
  );
}
