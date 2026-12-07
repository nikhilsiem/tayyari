"use client";
// The parent's page, opened from the link their child sent: the notice in plain words, then a code to the
// parent's phone (proof they hold the number the child named), then agree or withdraw. Works without signing in.
import { use, useCallback, useEffect, useState } from "react";
import { NOTICE } from "@/lib/consent-notice";
import { authError, ta, type AuthKey } from "@/lib/ui/i18n-auth";

interface Info {
  child: string;
  parentPhone: string;
  status: "pending" | "granted" | "revoked";
  decidedAt: string | null;
}

const primary = "press min-h-14 w-full rounded-full bg-accent px-6 text-lg font-bold text-on-accent disabled:opacity-50";
const secondary = "press min-h-12 w-full rounded-full bg-surface-2 px-5 font-semibold disabled:opacity-50";

export default function ConsentPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = use(params);
  const [lang, setLang] = useState<"en" | "hi">("hi");
  const [info, setInfo] = useState<Info | null | "missing">(null);
  const [codeSent, setCodeSent] = useState(false);
  const [code, setCode] = useState("");
  const [ticked, setTicked] = useState(false);
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const s = (k: AuthKey, v?: Record<string, string | number>) => ta(lang, k, v);
  const n = NOTICE[lang];

  const load = useCallback(async () => {
    const res = await fetch(`/api/auth/consent/${token}`).catch(() => null);
    setInfo(res?.ok ? ((await res.json()) as Info) : "missing");
  }, [token]);
  useEffect(() => {
    void load();
  }, [load]);

  const post = async (body: unknown) => {
    const res = await fetch(`/api/auth/consent/${token}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
    return { ok: res.ok, j: (await res.json().catch(() => ({}))) as { error?: string; retryAfter?: number; devCode?: string } };
  };
  const run = async (f: () => Promise<void>) => {
    if (busy) return;
    setBusy(true);
    setMsg("");
    try {
      await f();
    } catch {
      setMsg(s("e_generic"));
    }
    setBusy(false);
  };
  const sendCode = () =>
    run(async () => {
      const { ok, j } = await post({ action: "send" });
      if (!ok) return setMsg(authError(lang, j.error, j.retryAfter));
      setCodeSent(true);
      if (j.devCode) setCode(j.devCode);
    });
  const decide = (action: "grant" | "revoke") =>
    run(async () => {
      const { ok, j } = await post({ action, code });
      if (!ok) return setMsg(authError(lang, j.error, j.retryAfter));
      setCode("");
      setCodeSent(false);
      setTicked(false);
      await load();
    });

  if (info === null) return <main className="min-h-dvh" />;
  if (info === "missing")
    return (
      <main className="mx-auto flex min-h-dvh max-w-xl flex-col justify-center px-6">
        <p className="text-center text-lg font-semibold">{s("pNotFound")}</p>
      </main>
    );

  const date = info.decidedAt ? new Date(info.decidedAt).toLocaleDateString(lang === "hi" ? "hi-IN" : "en-IN", { day: "numeric", month: "long", year: "numeric" }) : "";
  const action: "grant" | "revoke" = info.status === "granted" ? "revoke" : "grant";

  return (
    <main className="mx-auto flex max-w-xl flex-col gap-5 px-5 py-8 leading-relaxed">
      <div className="flex items-center justify-between gap-3">
        <p className="font-semibold text-muted">{s("pTitle")} · Brightor</p>
        <button type="button" onClick={() => setLang(lang === "hi" ? "en" : "hi")} className="press min-h-11 rounded-full bg-surface-2 px-4 font-semibold">
          {s("pLang")}
        </button>
      </div>
      <h1 className="text-2xl font-extrabold tracking-tight">{n.heading(info.child)}</h1>

      {info.status !== "pending" && (
        <div className="rounded-2xl bg-surface-2 p-4 font-semibold">
          {s(info.status === "granted" ? "pGiven" : "pRevoked", { date, child: info.child })} {s("pChangeMind")}
        </div>
      )}

      <p>{n.intro}</p>
      {n.sections.map((sec) => (
        <section key={sec.title}>
          <h2 className="text-lg font-bold text-accent-2">{sec.title}</h2>
          <ul className="mt-1 list-disc space-y-1 pl-5">
            {sec.points.map((p) => (
              <li key={p}>{p}</li>
            ))}
          </ul>
        </section>
      ))}

      <div className="flex flex-col gap-3 rounded-3xl border border-border bg-card p-4">
        <label className="flex items-start gap-3 font-semibold">
          <input type="checkbox" checked={ticked} onChange={(e) => setTicked(e.target.checked)} className="mt-1 h-6 w-6 shrink-0" />
          {action === "grant" ? n.agree : n.withdraw}
        </label>
        {!codeSent ? (
          <button type="button" onClick={() => void sendCode()} disabled={busy || !ticked} className={action === "grant" ? primary : secondary}>
            {s("pSendCode", { phone: info.parentPhone })}
          </button>
        ) : (
          <form onSubmit={(e) => (e.preventDefault(), void decide(action))} className="flex flex-col gap-3">
            <p className="text-muted">{s("pCodeHint", { phone: info.parentPhone })}</p>
            <input
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
              aria-label={s("code")}
              placeholder={s("code")}
              inputMode="numeric"
              autoComplete="one-time-code"
              className="min-h-14 rounded-2xl border border-border bg-card px-4 text-center text-2xl font-bold tracking-[0.4em] outline-none focus:border-accent-2"
            />
            <button type="submit" disabled={busy || !ticked || code.length !== 6} className={action === "grant" ? primary : secondary}>
              {action === "grant" ? s("pAgree") : s("pWithdraw")}
            </button>
            <button type="button" onClick={() => void sendCode()} disabled={busy} className={secondary}>
              {s("resend")}
            </button>
          </form>
        )}
        <p role="alert" aria-live="polite" className="min-h-6 text-center font-semibold text-danger">
          {msg}
        </p>
      </div>
    </main>
  );
}
