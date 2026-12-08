// The offer to tutors (docs/PILOT.md): one batch, 30 days free, then a flat monthly price for up to 40 students.
// The price under test comes from the outreach link (?p=999 or ?p=1499, lib/teachers.ts BATCH_PRICES), so each tutor
// sees the one price they were offered; without it, the lower one.
import Link from "next/link";
import { BATCH_PRICES, BATCH_SIZE, TRIAL_DAYS } from "@/lib/teachers";

export const metadata = {
  title: "Brightor for tutors: your students practise with your AI between classes, and you check it",
  description: `Your notes and your way of teaching, for your batch, by voice and text in Indian languages. You approve its answers. ${TRIAL_DAYS} days free for one batch.`,
};

const STEPS = [
  ["Add your notes and the way you teach", "Formula sheets, tricks, past answers. A short interview picks up how you explain. A photo is optional: your initials work too."],
  ["Choose what you check", "Check every answer before students see it, only the ones your notes don't cover, or none. Your AI gives a hint first and the full solution only when asked."],
  ["Share your batch code", "Post the link and code in your batch's WhatsApp group. Only students with the code can use your AI."],
  ["Teach the next class from what they asked", "See what your batch asked, where they got stuck, and how many answers were right. Send parents a weekly note in one tap."],
];

const CONTROL = [
  "You approve answers: nothing you have not checked reaches students, if you choose that.",
  "Hints before answers, so students think first instead of copying.",
  "Every answer it can't find in your notes comes to you, not to a guess.",
  "Students always see that it is an AI made with you. Delete it in one tap.",
];

export default async function ForTeachersPage({ searchParams }: { searchParams: Promise<{ p?: string }> }) {
  const p = Number((await searchParams).p);
  const price = (BATCH_PRICES as readonly number[]).includes(p) ? p : BATCH_PRICES[0];
  const rs = `Rs ${price.toLocaleString("en-IN")}`;
  return (
    <div className="scroll-area absolute inset-0">
      <main className="page-col space-y-6 px-5 pb-14 pt-[max(1.25rem,env(safe-area-inset-top))]">
        <Link href="/" className="inline-flex min-h-11 items-center text-sm font-bold text-accent">
          ‹ Brightor
        </Link>
        <section>
          <p className="text-sm font-bold text-accent">For JEE, NEET and board tutors</p>
          <h1 className="mt-1 text-[1.85rem] font-extrabold leading-[1.15]">Your batch practises with your AI between classes. You check what it says.</h1>
          <p className="mt-3 text-[1.02rem] text-muted">
            Students ask at 10 pm, in Hindi or English, by voice or by typing. Your AI answers from your notes, gives a hint before the full solution, and sends you anything it is not sure of. You see where the batch is stuck before the next class.
          </p>
          <Link href="/teach/new" className="press mt-5 flex min-h-14 w-full items-center justify-center rounded-[var(--radius)] bg-accent-strong px-6 text-[1.05rem] font-extrabold text-on-accent">
            Start my {TRIAL_DAYS}-day free trial
          </Link>
          <p className="mt-2 text-center text-sm text-muted">
            One batch, up to {BATCH_SIZE} students, free for {TRIAL_DAYS} days · then {rs} a month for the batch
          </p>
          <ul className="mt-3 flex flex-wrap justify-center gap-2 text-xs font-bold">
            {["No card needed", "Pay by UPI after the trial", "Stop any time"].map((x) => (
              <li key={x} className="rounded-full bg-accent-2-soft px-3 py-1.5 text-success">
                ✓ {x}
              </li>
            ))}
          </ul>
        </section>

        {/* What the student sees: a phone-sized preview, so a tutor can picture it before signing up. */}
        <section aria-label="What your students see" className="mx-auto w-full max-w-[300px] rounded-[30px] border-[6px] border-fg/85 bg-bg p-3 shadow-[var(--shadow)]">
          <p className="text-center text-[0.7rem] font-bold text-muted">What your students see</p>
          <div className="card mt-2 p-3">
            <div className="flex items-center gap-3">
              <span aria-hidden className="inline-flex h-14 w-14 items-center justify-center rounded-full bg-accent-strong text-lg font-extrabold text-on-accent">
                YN
              </span>
              <div className="min-w-0">
                <p className="flex items-center gap-1.5 font-extrabold">
                  Your name <span className="rounded-full bg-highlight px-1.5 py-0.5 text-[0.65rem] text-[#1b2433]">AI</span>
                </p>
                <p className="text-xs text-muted">JEE physics</p>
              </div>
            </div>
            <div className="mt-3 rounded-[var(--radius-sm)] bg-surface-2 p-2.5 text-[0.8125rem]">
              <p className="text-xs font-bold text-muted">Student</p>
              <p>Sir, projectile ki range 45° pe maximum kyun hoti hai?</p>
            </div>
            <div className="mt-2 rounded-[var(--radius-sm)] border border-border p-2.5 text-[0.8125rem]">
              <p className="text-xs font-bold text-success">From your notes · Hint</p>
              <p>Range ka formula likho: R = u² sin 2θ / g. Ab socho, sin kab sabse bada hota hai?</p>
            </div>
            <div className="mt-2 rounded-full border border-border py-1.5 text-center text-xs font-bold">Show me the full answer</div>
          </div>
        </section>

        <section>
          <h2 className="mb-3 text-lg font-extrabold">How it works</h2>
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

        <section className="card p-4">
          <h2 className="text-lg font-extrabold">You stay in control</h2>
          <ul className="mt-2 space-y-2 text-[0.95rem]">
            {CONTROL.map((x) => (
              <li key={x} className="flex gap-2">
                <span className="mt-0.5 text-success" aria-hidden>
                  ✓
                </span>
                <span>{x}</span>
              </li>
            ))}
          </ul>
        </section>

        <section className="card p-4">
          <h2 className="text-lg font-extrabold">Price</h2>
          <p className="mt-1 text-2xl font-extrabold text-accent">{rs} a month</p>
          <p className="text-sm text-muted">for one batch of up to {BATCH_SIZE} students, after {TRIAL_DAYS} free days. One flat price: no per-student counting, no commission.</p>
          <p className="mt-2 text-sm">At the end of the trial you see what your batch did with it: active students, questions, and how many answers you checked were right. Then you decide.</p>
        </section>

        <Link href="/teach/new" className="press flex min-h-14 w-full items-center justify-center rounded-[var(--radius)] bg-accent-strong px-6 text-[1.05rem] font-extrabold text-on-accent">
          Start my {TRIAL_DAYS}-day free trial
        </Link>
      </main>
    </div>
  );
}
