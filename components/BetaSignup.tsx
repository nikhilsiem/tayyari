"use client";
// Public beta signup. Every channel links here with ?src=<channel>; a signup gets its own referral link.
// Students under 18 are not asked for details: they get a message to forward to a parent instead.
import Link from "next/link";
import { useEffect, useState } from "react";

const PREORDER_URL = process.env.NEXT_PUBLIC_PREORDER_URL ?? "";
const SITE = process.env.NEXT_PUBLIC_SITE_URL ?? "";

type Role = "parent" | "student18" | "teacher" | "minor";
const ROLES: [Role, string][] = [
  ["parent", "Parent"],
  ["minor", "Student (under 18)"],
  ["student18", "Student 18+ / dropper"],
  ["teacher", "Teacher / coaching"],
];
const EXAMS = [["jee", "JEE"], ["neet", "NEET"], ["boards", "Class 9–12 boards"], ["other", "Other"]] as const;
const LANGS = [["en", "English"], ["hi", "हिन्दी"], ["ta", "தமிழ்"], ["te", "తెలుగు"], ["mr", "मराठी"], ["bn", "বাংলা"], ["kn", "ಕನ್ನಡ"]] as const;
const PRICES = [
  ["free_only", "Only if free"],
  ["49_week", "₹49 for an exam week"],
  ["149_month", "₹149 a month"],
  ["999_year", "₹999 a year"],
] as const;

const chip = (on: boolean) =>
  `press min-h-11 rounded-full border px-4 text-sm font-semibold ${on ? "border-accent-2 bg-accent-2 text-on-accent-2" : "border-border bg-card"}`;

export default function BetaSignup() {
  const [role, setRole] = useState<Role | null>(null);
  const [exam, setExam] = useState("");
  const [language, setLanguage] = useState("hi");
  const [price, setPrice] = useState("");
  const [contact, setContact] = useState("");
  const [city, setCity] = useState("");
  const [pain, setPain] = useState("");
  const [consent, setConsent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [refCode, setRefCode] = useState<string | null>(null);
  const [tags, setTags] = useState<{ src?: string; ref?: string }>({});
  const [origin, setOrigin] = useState(SITE);

  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    setTags({ src: q.get("src") ?? q.get("utm_source") ?? undefined, ref: q.get("ref") ?? undefined });
    if (!SITE) setOrigin(window.location.origin);
  }, []);

  const ready = role && role !== "minor" && exam && price && contact.trim() && consent;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ready || busy) return;
    setBusy(true);
    setErr("");
    const res = await fetch("/api/waitlist", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ role, exam, language, price, contact, city, pain, consent, src: tags.src, ref: tags.ref }),
    }).catch(() => null);
    setBusy(false);
    if (res?.ok) return setRefCode(((await res.json()) as { refCode: string }).refCode);
    setErr(res?.status === 400 ? "Please check the WhatsApp number or email." : "Something went wrong. Please try again in a minute.");
  };

  const myLink = `${origin}/beta?src=referral&ref=${refCode ?? ""}`;
  const parentMsg = `Mummy/Papa, I found Tayyari: an AI teacher (Vigya) who explains JEE/NEET/board doubts by voice in Hindi and other Indian languages. A parent has to sign up for the free beta. Can you do it? ${origin}/beta?src=kid-forward${tags.ref ? `&ref=${tags.ref}` : ""}`;
  const shareMsg = `I joined the free beta of Tayyari: Vigya explains JEE/NEET/board doubts by voice, in Hindi, Tamil, Telugu and more. Try it: ${myLink}`;

  if (refCode !== null) {
    return (
      <section className="mt-6 rounded-[24px] border border-border bg-card p-5 shadow-[var(--shadow-sm)]">
        <h2 className="text-xl font-extrabold">You&apos;re on the list 🎉</h2>
        <p className="mt-2 text-muted">We send beta invites in small groups on WhatsApp or email. Invite friends to move up: each friend who joins with your link puts you earlier in the queue.</p>
        {refCode && (
          <>
            <p className="mt-4 break-all rounded-xl bg-surface-2 p-3 font-mono text-sm">{myLink}</p>
            <a href={`https://wa.me/?text=${encodeURIComponent(shareMsg)}`} target="_blank" rel="noopener" className="press mt-3 flex min-h-12 items-center justify-center rounded-full bg-[#1f8f4e] px-5 font-bold text-white">
              Share on WhatsApp
            </a>
          </>
        )}
        {PREORDER_URL && refCode && (
          <div className="mt-5 rounded-2xl bg-accent-soft p-4">
            <p className="font-bold">Founder price: ₹999/year, locked for life</p>
            <p className="mt-1 text-sm">Reserve it with a fully refundable ₹99 deposit. Founders get invited first.</p>
            <a
              href={PREORDER_URL}
              target="_blank"
              rel="noopener"
              onClick={() => void fetch("/api/waitlist", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "preorder_click", refCode }) })}
              className="press mt-3 flex min-h-12 items-center justify-center rounded-full bg-accent-strong px-5 font-bold text-on-accent"
            >
              Reserve for ₹99
            </a>
          </div>
        )}
        <Link href="/live?demo=1" className="press mt-4 flex min-h-12 items-center justify-center rounded-full border border-border px-5 font-bold">
          Watch a 1-minute demo call
        </Link>
      </section>
    );
  }

  return (
    <form onSubmit={submit} className="mt-6 flex flex-col gap-5">
      <fieldset>
        <legend className="mb-2 font-bold">I am a…</legend>
        <div className="flex flex-wrap gap-2">
          {ROLES.map(([v, l]) => (
            <button type="button" key={v} className={chip(role === v)} aria-pressed={role === v} onClick={() => setRole(v)}>{l}</button>
          ))}
        </div>
      </fieldset>

      {role === "minor" && (
        <div className="rounded-2xl bg-accent-2-soft p-4">
          <p className="font-bold">A parent needs to sign up for you</p>
          <p className="mt-1 text-sm">Because you are under 18, we only take sign-ups from a parent or guardian. Send them this message:</p>
          <a href={`https://wa.me/?text=${encodeURIComponent(parentMsg)}`} target="_blank" rel="noopener" className="press mt-3 flex min-h-12 items-center justify-center rounded-full bg-[#1f8f4e] px-5 font-bold text-white">
            Send to my parent on WhatsApp
          </a>
        </div>
      )}

      {role && role !== "minor" && (
        <>
          <fieldset>
            <legend className="mb-2 font-bold">{role === "parent" ? "My child is preparing for" : "Preparing for / teaching"}</legend>
            <div className="flex flex-wrap gap-2">
              {EXAMS.map(([v, l]) => (
                <button type="button" key={v} className={chip(exam === v)} aria-pressed={exam === v} onClick={() => setExam(v)}>{l}</button>
              ))}
            </div>
          </fieldset>
          <fieldset>
            <legend className="mb-2 font-bold">Language Vigya should speak</legend>
            <div className="flex flex-wrap gap-2">
              {LANGS.map(([v, l]) => (
                <button type="button" key={v} className={chip(language === v)} aria-pressed={language === v} onClick={() => setLanguage(v)}>{l}</button>
              ))}
            </div>
          </fieldset>
          <fieldset>
            <legend className="mb-1 font-bold">If Vigya clears your doubts well, what would you pay?</legend>
            <p className="mb-2 text-sm text-muted">The beta is free. This helps us set a fair price. Be honest!</p>
            <div className="flex flex-wrap gap-2">
              {PRICES.map(([v, l]) => (
                <button type="button" key={v} className={chip(price === v)} aria-pressed={price === v} onClick={() => setPrice(v)}>{l}</button>
              ))}
            </div>
          </fieldset>
          <label className="flex flex-col gap-1 font-bold">
            WhatsApp number or email
            <input value={contact} onChange={(e) => setContact(e.target.value)} inputMode="email" autoComplete="email" placeholder="98765 43210" className="min-h-12 rounded-xl border border-border bg-card px-3 font-normal" />
          </label>
          <label className="flex flex-col gap-1 font-bold">
            City <span className="text-sm font-normal text-muted">(optional)</span>
            <input value={city} onChange={(e) => setCity(e.target.value)} autoComplete="address-level2" className="min-h-12 rounded-xl border border-border bg-card px-3 font-normal" />
          </label>
          <label className="flex flex-col gap-1 font-bold">
            What is the hardest part of studying right now? <span className="text-sm font-normal text-muted">(optional)</span>
            <textarea value={pain} onChange={(e) => setPain(e.target.value)} rows={2} maxLength={400} className="rounded-xl border border-border bg-card p-3 font-normal" />
          </label>
          <label className="flex items-start gap-3 text-sm">
            <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} className="mt-1 h-5 w-5" />
            <span>
              I am 18 or older, and Tayyari may contact me about the beta. My details are used only for this and are deleted on request. <Link href="/privacy" className="underline">Privacy note</Link>
            </span>
          </label>
          <button type="submit" disabled={!ready || busy} className="press min-h-14 rounded-full bg-accent-strong px-6 text-lg font-bold text-on-accent disabled:opacity-50">
            {busy ? "Joining…" : "Join the free beta"}
          </button>
          <p role="alert" aria-live="polite" className="min-h-6 text-center font-semibold text-danger">{err}</p>
        </>
      )}
    </form>
  );
}
