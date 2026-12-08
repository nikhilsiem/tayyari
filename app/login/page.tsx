"use client";
// Phone login, then the profile, then (for a student under 18) a parent's consent; once signed in, the account.
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { usePrefs } from "@/lib/ui/prefs";
import { authError, ta, type AuthKey } from "@/lib/ui/i18n-auth";
import TeacherFace from "@/components/TeacherFace";

interface Me {
  signedIn: boolean;
  status?: "profile" | "consent" | "ok";
  account?: { name: string; role: "student" | "teacher" | null; birthYear: number | null; phone: string };
  consent?: { status: "pending" | "granted" | "revoked"; parentPhone: string; link: string | null } | null;
}
type Err = { error?: string; retryAfter?: number; devCode?: string };

const input = "min-h-14 w-full rounded-2xl border border-border bg-card px-4 text-lg outline-none focus:border-accent-2";
const primary = "press min-h-14 w-full rounded-full bg-accent px-6 text-lg font-bold text-on-accent disabled:opacity-50";
const secondary = "press min-h-12 w-full rounded-full bg-surface-2 px-5 font-semibold";

async function call(url: string, method: string, body?: unknown): Promise<{ ok: boolean; j: Me & Err }> {
  const res = await fetch(url, { method, headers: { "content-type": "application/json" }, body: body === undefined ? undefined : JSON.stringify(body) });
  return { ok: res.ok, j: await res.json().catch(() => ({})) };
}

export default function LoginPage() {
  const router = useRouter();
  const { lang, profile } = usePrefs();
  const s = (k: AuthKey, v?: Record<string, string | number>) => ta(lang, k, v);
  const [me, setMe] = useState<Me | null>(null);
  const [phone, setPhone] = useState("");
  const [codeSent, setCodeSent] = useState(false);
  const [code, setCode] = useState("");
  const [name, setName] = useState("");
  const [role, setRole] = useState<"student" | "teacher">("student");
  const [birthYear, setBirthYear] = useState("");
  const [adult, setAdult] = useState(false);
  const [parentPhone, setParentPhone] = useState("");
  const [askAgain, setAskAgain] = useState(false);
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  const [mine, setMine] = useState<{ id: string; name: string; portrait: string }[]>([]);

  const refresh = useCallback(async () => {
    const { j } = await call("/api/auth/me", "GET").catch(() => ({ j: { signedIn: false } as Me & Err }));
    setMe(j);
    return j;
  }, []);
  useEffect(() => {
    void refresh();
  }, [refresh]);
  useEffect(() => {
    if (!name && profile?.name) setName(profile.name);
  }, [profile, name]);
  // A teacher account: the teachers it manages.
  useEffect(() => {
    if (me?.status !== "ok" || me.account?.role !== "teacher") return setMine([]);
    void fetch("/api/auth/teachers")
      .then((r) => r.json())
      .then((j: { teachers?: { id: string; name: string; portrait: string }[] }) => setMine(j.teachers ?? []))
      .catch(() => undefined);
  }, [me]);
  // Waiting for the parent: check every 5 s while the page is open.
  useEffect(() => {
    if (me?.status !== "consent" || me.consent?.status !== "pending" || askAgain) return;
    const id = setInterval(() => void refresh(), 5000);
    return () => clearInterval(id);
  }, [me, askAgain, refresh]);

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
  const fail = (j: Err) => setMsg(authError(lang, j.error, j.retryAfter));

  const sendCode = () =>
    run(async () => {
      const { ok, j } = await call("/api/auth/otp", "POST", { phone });
      if (!ok) return fail(j);
      setCodeSent(true);
      if (j.devCode) setCode(j.devCode); // only outside production with OTP_DEV_ECHO=1
    });
  const verify = () =>
    run(async () => {
      const { ok, j } = await call("/api/auth/verify", "POST", { phone, code });
      if (!ok) return fail(j);
      setCode("");
      setCodeSent(false);
      await refresh();
    });
  const saveProfile = () =>
    run(async () => {
      const { ok, j } = await call("/api/auth/me", "PATCH", { name, role, birthYear: Number(birthYear), adultConfirmed: adult });
      if (!ok) return fail(j);
      setMe(j);
    });
  const askParent = () =>
    run(async () => {
      const { ok, j } = await call("/api/auth/consent", "POST", { parentPhone });
      if (!ok) return fail(j);
      setAskAgain(false);
      await refresh();
    });
  const signOut = () =>
    run(async () => {
      await call("/api/auth/logout", "POST");
      setMe({ signedIn: false });
    });
  const del = () =>
    run(async () => {
      if (!window.confirm(s("delConfirm"))) return;
      const { ok, j } = await call("/api/auth/me", "DELETE");
      if (!ok) return fail(j);
      setMe({ signedIn: false });
      setMsg(s("deleted"));
    });

  const year = new Date().getFullYear();
  const borderline = Number(birthYear) === year - 18;
  const link = me?.consent?.link ? `${typeof window === "undefined" ? "" : window.location.origin}${me.consent.link}` : "";

  let body: React.ReactNode = null;
  let title = s("title");
  if (!me) {
    body = null;
  } else if (!me.signedIn) {
    if (!codeSent) {
      body = (
        <form onSubmit={(e) => (e.preventDefault(), void sendCode())} className="flex flex-col gap-3">
          <p className="text-center text-muted">{s("phoneHint")}</p>
          <div className="flex items-center gap-2">
            <span className="min-h-14 rounded-2xl bg-surface-2 px-4 py-4 text-lg font-semibold">+91</span>
            <input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder={s("phone")} aria-label={s("phone")} inputMode="tel" autoComplete="tel-national" className={input} />
          </div>
          <button type="submit" disabled={busy || phone.replace(/\D/g, "").length < 10} className={primary}>
            {s("sendCode")}
          </button>
        </form>
      );
    } else {
      title = s("codeTitle");
      body = (
        <form onSubmit={(e) => (e.preventDefault(), void verify())} className="flex flex-col gap-3">
          <p className="text-center text-muted">{s("codeHint", { phone: `+91 ${phone.replace(/\D/g, "").slice(-10)}` })}</p>
          <input
            value={code}
            onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
            placeholder={s("code")}
            aria-label={s("code")}
            inputMode="numeric"
            autoComplete="one-time-code"
            className={`${input} text-center text-2xl font-bold tracking-[0.4em]`}
          />
          <button type="submit" disabled={busy || code.length !== 6} className={primary}>
            {s("verify")}
          </button>
          <div className="flex gap-2">
            <button type="button" onClick={() => void sendCode()} disabled={busy} className={secondary}>
              {s("resend")}
            </button>
            <button type="button" onClick={() => (setCodeSent(false), setCode(""), setMsg(""))} className={secondary}>
              {s("changeNumber")}
            </button>
          </div>
        </form>
      );
    }
  } else if (me.status === "profile") {
    title = s("profileTitle");
    body = (
      <form onSubmit={(e) => (e.preventDefault(), void saveProfile())} className="flex flex-col gap-3">
        <input value={name} onChange={(e) => setName(e.target.value)} placeholder={s("name")} aria-label={s("name")} autoComplete="name" className={input} />
        <fieldset className="flex flex-col gap-2">
          <legend className="mb-1 font-semibold">{s("iam")}</legend>
          <div className="flex gap-2">
            {(["student", "teacher"] as const).map((r) => (
              <button key={r} type="button" aria-pressed={role === r} onClick={() => setRole(r)} className={`press min-h-12 flex-1 rounded-full px-4 font-bold ${role === r ? "bg-accent text-on-accent" : "bg-surface-2"}`}>
                {s(r)}
              </button>
            ))}
          </div>
        </fieldset>
        <input value={birthYear} onChange={(e) => setBirthYear(e.target.value.replace(/\D/g, "").slice(0, 4))} placeholder={s("birthYear")} aria-label={s("birthYear")} inputMode="numeric" className={input} />
        {borderline && (
          <label className="flex min-h-12 items-center gap-3 font-semibold">
            <input type="checkbox" checked={adult} onChange={(e) => setAdult(e.target.checked)} className="h-6 w-6" />
            {s("turned18")}
          </label>
        )}
        <button type="submit" disabled={busy || name.trim().length < 2 || birthYear.length !== 4} className={primary}>
          {s("save")}
        </button>
      </form>
    );
  } else if (me.status === "consent" && (!me.consent || me.consent.status !== "pending" || askAgain)) {
    title = s("parentTitle");
    body = (
      <form onSubmit={(e) => (e.preventDefault(), void askParent())} className="flex flex-col gap-3">
        {me.consent?.status === "revoked" && !askAgain && <p className="rounded-2xl bg-surface-2 p-3 font-semibold">{s("revoked")}</p>}
        <p className="text-muted">{s("parentHint")}</p>
        <div className="flex items-center gap-2">
          <span className="min-h-14 rounded-2xl bg-surface-2 px-4 py-4 text-lg font-semibold">+91</span>
          <input value={parentPhone} onChange={(e) => setParentPhone(e.target.value)} placeholder={s("parentPhone")} aria-label={s("parentPhone")} inputMode="tel" className={input} />
        </div>
        <button type="submit" disabled={busy || parentPhone.replace(/\D/g, "").length < 10} className={primary}>
          {s("makeLink")}
        </button>
      </form>
    );
  } else if (me.status === "consent") {
    title = s("waitTitle");
    body = (
      <div className="flex flex-col gap-3">
        <p className="text-muted">{s("waitHint", { phone: me.consent!.parentPhone })}</p>
        <p className="break-all rounded-2xl bg-surface-2 p-3 text-sm">{link}</p>
        <a href={`https://wa.me/?text=${encodeURIComponent(`${s("shareText")} ${link}`)}`} target="_blank" rel="noreferrer" className={`${primary} flex items-center justify-center`}>
          {s("share")}
        </a>
        <button type="button" onClick={() => void navigator.clipboard?.writeText(link).then(() => setCopied(true))} className={secondary}>
          {copied ? s("copied") : s("copy")}
        </button>
        <button type="button" onClick={() => setAskAgain(true)} className={secondary}>
          {s("wrongParent")}
        </button>
      </div>
    );
  } else {
    title = s("account");
    body = (
      <div className="flex flex-col gap-3">
        <div className="rounded-2xl bg-surface-2 p-4">
          <p className="text-lg font-bold">{me.account?.name}</p>
          <p className="text-muted">
            {me.account?.phone} · {me.account?.role ? s(me.account.role) : ""}
          </p>
          {me.consent?.status === "granted" && <p className="mt-1 text-sm text-muted">{s("consentGiven", { phone: me.consent.parentPhone })}</p>}
        </div>
        {mine.length > 0 && (
          <div className="flex flex-col gap-2">
            <p className="font-semibold">{s("yourTeachers")}</p>
            {mine.map((t) => (
              <Link key={t.id} href={`/teach/${t.id}`} className="press flex min-h-14 items-center gap-3 rounded-2xl border border-border bg-card px-3 font-bold">
                <TeacherFace t={t} alt="" className="h-10 w-10 rounded-full object-cover object-[50%_28%]" />
                <span className="flex-1">{t.name}</span>
              </Link>
            ))}
          </div>
        )}
        <button type="button" onClick={() => router.push(me.account?.role === "teacher" ? "/teach/new" : "/")} className={primary}>
          {me.account?.role === "teacher" ? s("newTeacher") : s("start")}
        </button>
        <button type="button" onClick={() => void signOut()} disabled={busy} className={secondary}>
          {s("signOut")}
        </button>
        <button type="button" onClick={() => void del()} disabled={busy} className="press min-h-12 w-full rounded-full px-5 font-semibold text-danger">
          {s("del")}
        </button>
      </div>
    );
  }

  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center gap-6 px-6 py-10">
      <h1 className="text-center text-2xl font-extrabold tracking-tight">{title}</h1>
      {body}
      <p role="alert" aria-live="polite" className="min-h-6 text-center font-semibold text-danger">
        {msg}
      </p>
    </main>
  );
}
