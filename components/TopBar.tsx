"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { LANGUAGES, type LanguageCode } from "@/lib/types";
import { t } from "@/lib/ui/i18n";
import { GlobeIcon } from "./icons";

export default function TopBar({ lang, onLang }: { lang: LanguageCode; onLang: (l: LanguageCode) => void }) {
  const path = usePathname();
  const tab = (href: string, label: string) => {
    const active = path === href;
    return (
      <Link
        href={href}
        aria-current={active ? "page" : undefined}
        className={`inline-flex min-h-11 items-center whitespace-nowrap rounded-full px-2.5 text-sm font-semibold ${
          active ? "bg-surface-2 text-fg" : "text-muted hover:text-fg"
        }`}
      >
        {label}
      </Link>
    );
  };
  return (
    <header className="sticky top-0 z-30 border-b border-border bg-bg/90 backdrop-blur pt-[env(safe-area-inset-top)]">
      <div className="mx-auto flex max-w-3xl items-center gap-1 px-3 py-1.5">
        {/* wordmark hides below 420px so long Indic tab labels fit at 360px */}
        <Link href="/" className="mr-1 flex min-h-11 items-center gap-2 font-extrabold tracking-tight">
          <img src="/icons/icon.svg" alt="" width={28} height={28} className="rounded-lg" />
          <span className="hidden text-lg min-[420px]:inline">Tayyari</span>
        </Link>
        <nav className="flex min-w-0 items-center" aria-label="Main">
          {tab("/", t(lang, "ask"))}
          {tab("/practice", t(lang, "practice"))}
        </nav>
        <label className="relative ml-auto flex min-h-11 items-center">
          <span className="sr-only">{t(lang, "language")}</span>
          <GlobeIcon className="pointer-events-none absolute left-2.5 h-4 w-4 text-muted" />
          <select
            value={lang}
            onChange={(e) => onLang(e.target.value as LanguageCode)}
            className="min-h-11 max-w-[7.5rem] appearance-none rounded-full border border-border bg-card py-1 pl-8 pr-3 text-sm font-semibold"
          >
            {LANGUAGES.map((l) => (
              <option key={l.code} value={l.code} lang={l.code.slice(0, 2)}>
                {l.native}
              </option>
            ))}
          </select>
        </label>
      </div>
    </header>
  );
}
