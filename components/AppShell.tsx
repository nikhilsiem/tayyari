"use client";
// App frame: full screen; bottom tab bar on phones, a left rail on tablets, a named sidebar on desktop; the settings
// sheet, toasts and first-run onboarding. The nav hides during a live call for full immersion.
import { startSync } from "@/lib/ui/sync";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { t } from "@/lib/ui/i18n";
import { usePrefs } from "@/lib/ui/prefs";
import { seedDemo } from "@/lib/ui/demo-seed";
import { isDemo } from "@/lib/ui/voice-engine";
import { BookIcon, ChatIcon, HomeIcon, MicIcon, UserIcon } from "./icons";
import Onboarding from "./Onboarding";
import SettingsSheet from "./SettingsSheet";

export default function AppShell({ children, hideNav = false }: { children: ReactNode; hideNav?: boolean }) {
  const prefs = usePrefs();
  const { lang, ready, profile } = prefs;
  const path = usePathname();
  const router = useRouter();
  const [settings, setSettings] = useState(false);
  const [toast, setToast] = useState<{ msg: string; key: number } | null>(null);

  useEffect(() => {
    document.documentElement.lang = lang; // drives :lang() typography for Indic scripts + screen readers
  }, [lang]);

  useEffect(() => {
    if (isDemo()) seedDemo();
  }, []);

  // A signed-in student's chats, progress and settings follow them to other devices.
  useEffect(() => startSync(), []);

  // Accounts: when the deployment requires them, sign in (and, under 18, get a parent's consent) first.
  useEffect(() => {
    let alive = true;
    fetch("/api/auth/me")
      .then((r) => r.json())
      .then((d: { required?: boolean; signedIn?: boolean; status?: string }) => alive && d.required && (!d.signedIn || d.status !== "ok") && router.replace("/login"))
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, [router]);

  // Pilot: without a valid access code, go and enter one.
  useEffect(() => {
    let alive = true;
    fetch("/api/pilot/me")
      .then((r) => r.json())
      .then((d: { pilot?: boolean; ok?: boolean }) => alive && d.pilot && !d.ok && router.replace("/join"))
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, [router]);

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
      <span className={`inline-flex h-8 w-12 items-center justify-center rounded-full transition-colors ${active ? "bg-accent-soft text-accent-strong" : "text-muted"}`}>{icon}</span>
      <span className={`w-full truncate text-center text-[0.68rem] leading-tight ${active ? "font-bold text-fg" : "font-semibold text-muted"}`}>{label}</span>
    </>
  );
  const cls = "nav-item press flex min-h-14 min-w-0 flex-1 flex-col items-center justify-center gap-0.5 rounded-2xl py-1";
  const link = (href: string, label: string, icon: ReactNode) => {
    const active = href === "/" ? path === "/" : path.startsWith(href) || (href === "/chats" && path === "/chat");
    return (
      <Link href={href} aria-current={active ? "page" : undefined} className={cls}>
        {item(active, label, icon)}
      </Link>
    );
  };

  return (
    <div className="app-frame">
      <div className="relative min-h-0 flex-1">{children}</div>

      {!hideNav && (
        <nav aria-label="Main" className="app-nav relative z-30 flex shrink-0 gap-0.5 border-t border-border bg-bg px-1 pb-[max(0.35rem,env(safe-area-inset-bottom))] pt-1">
          <Link href="/" className="app-brand" aria-label="Brightor home">
            <img src="/icons/icon.svg" alt="" width={40} height={40} className="h-10 w-10 shrink-0 rounded-xl" />
            <span className="app-brand-name text-[1.35rem] font-extrabold tracking-tight">Brightor</span>
          </Link>
          {link("/", t(lang, "navHome"), <HomeIcon className="h-5 w-5" />)}
          {link("/live", t(lang, "navLive"), <MicIcon className="h-5 w-5" />)}
          {link("/chats", t(lang, "navChats"), <ChatIcon className="h-5 w-5" />)}
          {link("/practice", t(lang, "practice"), <BookIcon className="h-5 w-5" />)}
          <button type="button" onClick={() => setSettings(true)} aria-haspopup="dialog" className={cls}>
            {item(settings, t(lang, "navProfile"), <UserIcon className="h-5 w-5" />)}
          </button>
        </nav>
      )}

      <div aria-live="polite" className="pointer-events-none absolute inset-x-0 bottom-[calc(5.5rem+env(safe-area-inset-bottom))] z-[60] flex justify-center px-4">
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
