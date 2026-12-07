// The offer to teachers and coaching institutes: what they get, what it costs, and the button to create one.
import Link from "next/link";

export const metadata = {
  title: "Brightor for teachers — your AI teacher, available to every student",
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
        <Link href="/" className="inline-flex min-h-11 items-center text-sm font-bold text-accent">
          ‹ Brightor
        </Link>
        <section>
          <p className="text-sm font-bold text-accent">For tutors and coaching centres</p>
          <h1 className="mt-1 text-[1.85rem] font-extrabold leading-[1.15]">You teach one batch at a time. Your AI teacher can help all of them.</h1>
          <p className="mt-3 text-[1.02rem] text-muted">
            Your students reach you at 10 pm, before the exam, in their own language, by voice. You see what they asked, so your next class starts where they are stuck.
          </p>
          <Link href="/teach/new" className="press mt-5 flex min-h-14 w-full items-center justify-center rounded-[var(--radius)] bg-accent-strong px-6 text-[1.05rem] font-extrabold text-on-accent">
            Create my AI teacher, free
          </Link>
          <p className="mt-2 text-center text-sm text-muted">Free for 10 students · then Rs 99 per active student a month</p>
          <ul className="mt-3 flex flex-wrap justify-center gap-2 text-xs font-bold">
            {["No setup fee", "No commission", "Cancel any time"].map((x) => (
              <li key={x} className="rounded-full bg-accent-2-soft px-3 py-1.5 text-success">
                ✓ {x}
              </li>
            ))}
          </ul>
        </section>

        {/* What the student sees: a phone-sized preview, so a teacher can picture it before signing up. */}
        <section aria-label="What your students see" className="mx-auto w-full max-w-[300px] rounded-[30px] border-[6px] border-fg/85 bg-bg p-3 shadow-[var(--shadow)]">
          <p className="text-center text-[0.7rem] font-bold text-muted">What your students see</p>
          <div className="card mt-2 p-3">
            <div className="flex items-center gap-3">
              <img src="/avatar/vigya-face.jpg" alt="" width={56} height={56} className="h-14 w-14 rounded-full object-cover" />
              <div className="min-w-0">
                <p className="flex items-center gap-1.5 font-extrabold">
                  Your name <span className="rounded-full bg-highlight px-1.5 py-0.5 text-[0.65rem] text-[#1b2433]">AI</span>
                </p>
                <p className="text-xs text-muted">12 years teaching JEE physics</p>
              </div>
            </div>
            <div className="mt-3 rounded-[var(--radius-sm)] bg-surface-2 p-2.5 text-[0.8125rem]">
              <p className="text-xs font-bold text-muted">Student</p>
              <p>Sir, projectile ki range 45° pe maximum kyun hoti hai?</p>
            </div>
            <div className="mt-2 rounded-[var(--radius-sm)] border border-border p-2.5 text-[0.8125rem]">
              <p className="text-xs font-bold text-success">From your notes</p>
              <p>Range R = u² sin 2θ / g. sin 2θ sabse bada tab hota hai jab 2θ = 90°, yaani θ = 45°…</p>
            </div>
            <div className="mt-3 flex min-h-11 items-center justify-center rounded-[var(--radius-sm)] bg-accent-strong text-sm font-extrabold text-on-accent">Talk to your teacher</div>
          </div>
        </section>

        <section>
          <h2 className="mb-3 text-lg font-extrabold">Ready in 2 minutes</h2>
          <ol className="grid gap-3">
            {STEPS.map(([title, body], i) => (
              <li key={title} className="card flex gap-3 p-4">
                <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-accent-strong font-extrabold text-on-accent">{i + 1}</span>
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
              <div key={p.name} className={`card p-4 ${p.featured ? "ring-2 ring-accent-strong" : ""}`}>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-lg font-extrabold">{p.name}</span>
                  {p.featured && <span className="rounded-full bg-highlight px-2 py-0.5 text-xs font-extrabold text-[#1b2433]">Most tutors</span>}
                </div>
                <p className="mt-0.5 font-extrabold text-accent">{p.price}</p>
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

        <section className="card p-4">
          <h2 className="text-lg font-extrabold">You stay in control</h2>
          <ul className="mt-2 space-y-2 text-[0.95rem]">
            {[
              "See every question your students ask, and the ones your notes don't cover yet.",
              "Edit your notes and style any time. Delete your AI teacher in one tap.",
              "Students always see an AI label. Your photo is used only for your AI teacher.",
              "Safety and honesty rules come first; students can report any answer.",
            ].map((x) => (
              <li key={x} className="flex gap-2">
                <span className="mt-0.5 text-success" aria-hidden>
                  ✓
                </span>
                <span>{x}</span>
              </li>
            ))}
          </ul>
        </section>

        <Link href="/teach/new" className="press flex min-h-14 w-full items-center justify-center rounded-[var(--radius)] bg-accent-strong px-6 text-[1.05rem] font-extrabold text-on-accent">
          Create my AI teacher, free
        </Link>
      </main>
    </div>
  );
}
