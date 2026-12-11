"use client";
import type { LanguageCode } from "@/lib/types";
import { t } from "@/lib/ui/i18n";
import type { Mode } from "@/lib/ui/prefs";
import { ChatIcon, MicIcon } from "./icons";

/** Segmented Text | Voice control. `tone="dark"` sits over the call stage. */
export default function ModeSwitch({ lang, mode, onMode, tone = "light" }: { lang: LanguageCode; mode: Mode; onMode: (m: Mode) => void; tone?: "light" | "dark" }) {
  const dark = tone === "dark";
  const opt = (m: Mode, label: string, Icon: typeof MicIcon) => {
    const on = mode === m;
    return (
      <button
        type="button"
        role="radio"
        aria-checked={on}
        onClick={() => onMode(m)}
        className={`press inline-flex min-h-10 items-center gap-1.5 rounded-full px-3 text-sm font-bold ${
          on
            ? dark
              ? "bg-white text-[#1b2433] shadow"
              : "bg-card text-fg shadow-[var(--shadow)]"
            : dark
              ? "text-white/80 hover:text-white"
              : "text-muted hover:text-fg"
        }`}
      >
        <Icon className="h-4 w-4" />
        <span className={on ? undefined : "mode-label-off"}>{label}</span>
      </button>
    );
  };
  return (
    <div
      role="radiogroup"
      aria-label={t(lang, "modeSwitch")}
      className={`inline-flex shrink-0 rounded-full p-1 ${dark ? "call-pill" : "bg-surface-2 ring-1 ring-border"}`}
    >
      {opt("text", t(lang, "modeText"), ChatIcon)}
      {opt("voice", t(lang, "modeVoice"), MicIcon)}
    </div>
  );
}
