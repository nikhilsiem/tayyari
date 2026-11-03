"use client";
// App frame: phone-width column, bottom navigation (Vigya · Practice · Profile), the settings
// sheet, toasts and first-run onboarding. The nav hides during a live call for full immersion.
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { t } from "@/lib/ui/i18n";
import { usePrefs } from "@/lib/ui/prefs";
import { BookIcon, UserIcon } from "./icons";
import Onboarding from "./Onboarding";
import SettingsSheet from "./SettingsSheet";

export default function AppShell({ children, hideNav = false }: { children: ReactNode; hideNav?: boolean }) {
  const prefs = usePrefs();
  const { lang, ready, profile } = prefs;
  const path = usePathname();
  const [settings, setSettings] = useState(false);
  const [toast, setToast] = useState<{ msg: string; key: number } | null>(null);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    const on = (e: Event) => {
      setToast({ msg: String((e as CustomEvent).detail), key: Date.now() });
      clearTimeout(timer);
      timer = setTimeout(() => setToast(null), 2800);
    };
    window.addEventListener("tayyari:toast", on);
    return () => (window.removeEventListener("tayyari:toast", on), clearTimeout(timer));
  }, []);

  const item = (active: boolean, label: string, icon: ReactNode) => (
    <>
      <span
        className={`inline-flex h-8 w-14 items-center justify-center rounded-full transition-colors ${
          active ? "bg-accent-soft text-accent-strong" : "text-muted"
        }`}
      >
        {icon}
      </span>
      <span className={`text-[0.72rem] leading-tight ${active ? "font-bold text-fg" : "font-semibold text-muted"}`}>{label}</span>
    </>
  );
  const cls = "press flex min-h-14 flex-1 flex-col items-center justify-center gap-0.5 rounded-2xl py-1";

  return (
    <div className="app-frame">
      <div className="relative min-h-0 flex-1">{children}</div>

      {!hideNav && (
        <nav aria-label="Main" className="relative z-30 flex shrink-0 gap-1 border-t border-border bg-bg px-2 pb-[max(0.35rem,env(safe-area-inset-bottom))] pt-1">
          <Link href="/" aria-current={path === "/" ? "page" : undefined} className={cls}>
            {item(
              path === "/",
              t(lang, "navVigya"),
              <img src="/avatar/vigya.jpg" alt="" width={24} height={24} className={`h-6 w-6 rounded-full object-cover object-[50%_30%] ${path === "/" ? "ring-2 ring-accent-strong" : "opacity-80 grayscale-[30%]"}`} />,
            )}
          </Link>
          <Link href="/practice" aria-current={path === "/practice" ? "page" : undefined} className={cls}>
            {item(path === "/practice", t(lang, "practice"), <BookIcon className="h-5 w-5" />)}
          </Link>
          <button type="button" onClick={() => setSettings(true)} aria-haspopup="dialog" className={cls}>
            {item(settings, t(lang, "navProfile"), <UserIcon className="h-5 w-5" />)}
          </button>
        </nav>
      )}

      <div aria-live="polite" className="pointer-events-none absolute inset-x-0 bottom-24 z-[60] flex justify-center px-4">
        {toast && (
          <div key={toast.key} className="toast rounded-full bg-fg px-4 py-2.5 text-sm font-semibold text-bg shadow-[var(--shadow-lg)]">
            {toast.msg}
          </div>
        )}
      </div>

      <SettingsSheet open={settings} onClose={() => setSettings(false)} prefs={prefs} />
      {ready && !profile && <Onboarding lang={lang} onLang={prefs.setLang} initialExam={prefs.exam} onDone={prefs.setProfile} />}
    </div>
  );
}
