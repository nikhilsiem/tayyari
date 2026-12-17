import Link from "next/link";
import type { Metadata } from "next";
import BetaSignup from "@/components/BetaSignup";

export const metadata: Metadata = {
  title: "Join the free beta — Tayyari",
  description: "Vigya explains JEE, NEET and Class 9–12 doubts by voice, step by step, in Hindi, Tamil, Telugu, Marathi, Bengali, Kannada and English. Free beta, no sales calls.",
  openGraph: {
    title: "Vigya: your AI teacher who explains doubts by voice, in your language",
    description: "JEE · NEET · Class 9–12 · 7 Indian languages. Join the free beta.",
    images: ["/avatar/vigya-face.jpg"],
  },
};

const POINTS = [
  ["🎙️", "Ask by voice, text or a photo", "Speak in Hinglish, Tamil, Telugu… Vigya answers the same way."],
  ["🧮", "Step-by-step working on screen", "Proper formulas, not a wall of text. Hints first, the full solution when you want it."],
  ["🌙", "There at 11 pm before your test", "No waiting for the teacher, no fear of asking a 'silly' doubt."],
  ["🛡️", "No ads, no sales calls, no EMIs", "Parents stay in control. Under-18s join through a parent."],
];

export default function BetaPage() {
  return (
    <main className="mx-auto max-w-xl px-5 pb-16 pt-8">
      <div className="flex items-center gap-4">
        <img src="/avatar/vigya-face.jpg" alt="Vigya" width={72} height={72} className="h-18 w-18 rounded-full object-cover ring-4 ring-accent-soft" />
        <p className="text-sm font-bold uppercase tracking-wide text-accent-2">Tayyari · free beta</p>
      </div>
      <h1 className="mt-4 text-3xl font-extrabold leading-tight tracking-tight">Your doubt, explained by voice, in your language.</h1>
      <p className="mt-3 text-lg text-muted">Vigya is an AI teacher for JEE, NEET and Class 9–12. Ask her anything from your syllabus, any time.</p>
      <ul className="mt-6 grid gap-3">
        {POINTS.map(([icon, title, sub]) => (
          <li key={title} className="flex gap-3 rounded-2xl bg-surface-2 p-4">
            <span className="text-2xl" aria-hidden>{icon}</span>
            <span><b className="block">{title}</b><span className="text-sm text-muted">{sub}</span></span>
          </li>
        ))}
      </ul>
      <Link href="/live?demo=1" className="mt-4 inline-flex min-h-11 items-center font-bold text-accent-2 underline">See a demo call first →</Link>
      <BetaSignup />
    </main>
  );
}
