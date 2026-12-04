// The offer to teachers and coaching institutes: what they get, what it costs, and the button to create one.
import Link from "next/link";

export const metadata = {
  title: "Tayyari for teachers — your AI teacher, available to every student",
  description: "Create an AI version of yourself with your face, a voice, your notes and your teaching style. Your students can study with you by voice, in 7 Indian languages, any time.",
};

const STEPS = [
  ["Upload a photo", "A front-facing photo. We animate the lips and eyes in the browser."],
  ["Pick a voice", "8 Indian voices (male and female) that speak English, Hindi, Tamil, Telugu, Marathi, Bengali and Kannada."],
  ["Add your notes and style", "Your formula sheets, tricks and the way you explain. Your AI answers from them first."],
  ["Share one link", "Post it in your WhatsApp group. Students tap it and start a voice call with you."],
];

const PLANS = [
  { name: "Starter", price: "Free", who: "Try it with one batch", points: ["1 AI teacher", "Up to 10 students", "Voice and text in 7 languages"] },
  { name: "Tutor", price: "Rs 99 per active student / month", who: "Independent teachers", points: ["Pay only for students who used it that month", "Your notes, up to about 75 pages", "Dashboard: what your students asked, and what no notes covered"], featured: true },
  { name: "Institute", price: "Rs 69 per student / month", who: "Coaching centres and schools, 500+ students, yearly", points: ["An AI teacher for every faculty member", "Batch reports and weak topics", "Your branding"] },
];

export default function ForTeachersPage() {
  return (
    <div className="scroll-area absolute inset-0">
      <main className="page-col space-y-6 px-5 pb-14 pt-[max(1.25rem,env(safe-area-inset-top))]">
        <Link href="/" className="text-sm font-bold text-accent-2">
          ← Tayyari
        </Link>
        <section className="relative overflow-hidden rounded-[28px] bg-gradient-to-br from-[#0f3b37] to-[#0b2a27] p-6 text-white shadow-[var(--shadow)]">
          <p className="text-xs font-extrabold uppercase tracking-wider text-[#5eead4]">For teachers and coaching institutes</p>
          <h1 className="mt-2 text-3xl font-extrabold leading-tight tracking-tight">You can teach one batch at a time. Your AI teacher can teach all of them.</h1>
          <p className="mt-3 text-sm text-white/90">
            Your students get you at 10 pm, before the exam, in their own language, by voice. You see what they asked, so your next class starts where they are stuck.
          </p>
          <Link href="/teach/new" className="press mt-5 inline-flex min-h-12 items-center rounded-full bg-[#45bfac] px-6 font-extrabold text-[#04201b]">
            Create my AI teacher, free
          </Link>
        </section>

        <section>
          <h2 className="mb-3 text-lg font-extrabold">Ready in 2 minutes</h2>
          <ol className="grid gap-3">
            {STEPS.map(([title, body], i) => (
              <li key={title} className="card flex gap-3 p-4">
                <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-accent font-extrabold text-white">{i + 1}</span>
                <span>
                  <span className="block font-extrabold">{title}</span>
                  <span className="block text-sm text-muted">{body}</span>
                </span>
              </li>
            ))}
          </ol>
        </section>

        <section>
          <h2 className="mb-3 text-lg font-extrabold">Plans</h2>
          <div className="grid gap-3">
            {PLANS.map((p) => (
              <div key={p.name} className={`card p-4 ${p.featured ? "ring-2 ring-accent" : ""}`}>
                <div className="flex items-baseline justify-between gap-2">
                  <span className="text-lg font-extrabold">{p.name}</span>
                  <span className="font-extrabold text-accent-strong">{p.price}</span>
                </div>
                <p className="text-sm text-muted">{p.who}</p>
                <ul className="mt-2 list-disc space-y-0.5 pl-5 text-sm">
                  {p.points.map((x) => (
                    <li key={x}>{x}</li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
          <p className="mt-2 text-xs text-muted">Early-access prices. Home tuition costs Rs 2,000–10,000 a month per student, so Rs 99 is a small add-on that students can pay for.</p>
        </section>

        <section className="card space-y-2 p-4 text-sm">
          <h2 className="font-extrabold">Safe by design</h2>
          <p>Students always see that they are talking to an AI. The photo must be yours or used with consent. Your notes and style guide the AI, but its safety and honesty rules always come first, and students can report any answer.</p>
        </section>
      </main>
    </div>
  );
}
