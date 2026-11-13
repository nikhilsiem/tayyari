"use client";
// Pilot access: the student types the code their teacher gave them; the server sets a signed cookie.
import { useRouter } from "next/navigation";
import { useState } from "react";
import { usePrefs } from "@/lib/ui/prefs";
import { tp } from "@/lib/ui/i18n-pilot";
import { VIGYA } from "@/lib/persona";

export default function JoinPage() {
  const router = useRouter();
  const { lang } = usePrefs();
  const [code, setCode] = useState("");
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setMsg("");
    try {
      const res = await fetch("/api/pilot/join", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ code }) });
      if (res.ok) return void router.replace("/");
      setMsg(res.status === 429 || res.status === 503 ? tp(lang, "joinBusy") : tp(lang, "joinBad"));
    } catch {
      setMsg(tp(lang, "joinBusy"));
    }
    setBusy(false);
  };

  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center gap-6 px-6 py-10">
      <div className="flex flex-col items-center gap-4 text-center">
        <img src={VIGYA.portrait} alt="" width={96} height={96} className="h-24 w-24 rounded-full border-4 border-card object-cover object-[50%_28%] shadow-[var(--shadow-sm)]" />
        <h1 className="text-2xl font-extrabold tracking-tight">{tp(lang, "joinTitle")}</h1>
        <p className="text-muted">{tp(lang, "joinHint")}</p>
      </div>
      <form onSubmit={submit} className="flex flex-col gap-3">
        <input
          value={code}
          onChange={(e) => setCode(e.target.value.toUpperCase())}
          placeholder={tp(lang, "joinPlaceholder")}
          aria-label={tp(lang, "joinPlaceholder")}
          autoCapitalize="characters"
          autoComplete="off"
          autoCorrect="off"
          spellCheck={false}
          inputMode="text"
          className="min-h-14 rounded-2xl border border-border bg-card px-4 text-center text-xl font-bold tracking-widest outline-none focus:border-accent-2"
        />
        <button type="submit" disabled={busy || code.trim().length < 4} className="press min-h-14 rounded-full bg-accent px-6 text-lg font-bold text-on-accent disabled:opacity-50">
          {tp(lang, "joinButton")}
        </button>
        <p role="alert" aria-live="polite" className="min-h-6 text-center font-semibold text-danger">
          {msg}
        </p>
      </form>
      <p className="text-center text-sm text-muted">{tp(lang, "joinPrivacy")}</p>
    </main>
  );
}
