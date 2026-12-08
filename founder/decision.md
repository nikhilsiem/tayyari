# Decision: proceed, but not as pitched

Written 8 Dec 2026, from the founder-pack evaluation in this folder (`summary.md`, `board.md`, `panel/results.md`,
`pricing.md`, `cfo.md`). Amounts in rupees.

## The answer

**Proceed with a 30-day validation sprint, not with the business as pitched.** Do not build more product until real
tutors have answered one question with money.

Why proceed at all:

- The pain is real and specific. Every simulated tutor recognised the 10 pm WhatsApp doubt flood, and nearly all 20
  would switch on the free tier for their own students. Interest is not the problem.
- No Indian product was found that answers a tutor's own batch from the tutor's own notes and hands the rest back to
  them. The gap exists.
- The hard part is already built: 7 languages, voice, the inbox handoff, knowledge checks, review and correct,
  batch codes, 360+ tests. A test costs time, not money.

Why not as pitched:

- **Price shape:** 0 of 20 tutors buy at Rs 99 per student; their acceptable range is Rs 20-80, and they think in
  batches, not heads ("Rs 15,000 a month for my centre").
- **Unit cost:** at today's Rs 52 per active student (plus Rs 17 for the 10 free students), every price tutors accept
  loses money on every student.
- **Trust:** 12 of 20 passed because a wrong answer in their name costs *them* a batch. The product asks for trust
  before it has earned any.
- **Focus:** 7 languages x 3 exams x Vigya x twins x embed x viva, with no single path proven with a real batch.

## What changes before you proceed

| # | Change | From | To |
|---|---|---|---|
| 1 | **Customer** | every tutor, 7 languages, 3 exams | one beachhead: e.g. Hindi/Hinglish JEE + NEET physics and maths tutors, one or two cities |
| 2 | **Price** | Rs 99 per active student, 10 free forever | a flat batch price after a 30-day free whole-batch trial; test Rs 999 vs Rs 1,499 per batch of up to 40 |
| 3 | **Cost per active student** | ~Rs 52 (voice-heavy) | Rs 20 or less: text-first, cached audio, capped voice minutes; measured, not estimated |
| 4 | **Trust model** | AI answers at once; tutor corrects afterwards | "Training wheels" for month 1: tutor approves before the student sees an answer (or only for low-confidence ones), hints before full answers, photo optional |
| 5 | **The pitch** | "an AI version of yourself" | the tutor's result: "get your evenings back; see where your batch is stuck; parents get a weekly report" |
| 6 | **Vigya** | free house tutor in the same product | kept out of the tutor pilot (it pulls Brightor into the fight with free ChatGPT/Gemini) |
| 7 | **Proof** | 63 answers of team testing | real tutors, real batches, a pre-payment for month 2 |

## The sprint: 14 Dec 2026 to 15 Jan 2027

**Write these lines down before the sprint starts, and do not move them afterwards.**

| Signal | Go (keep building) | Kill or pivot |
|---|---|---|
| Tutors who start a free batch trial | 5 or more | fewer than 3 |
| Students active weekly in week 4, per batch | 40% or more | under 15% |
| Answers the tutor marks correct | 90% or more | under 80% |
| Tutors who **pre-pay month 2** by UPI | 3 of 5 or more | 0 |
| Cost per active student, measured | Rs 25 or less | over Rs 50 with no clear lever |

**Timing risk:** JEE Main session 1 and board exams fall in January to March, when tutors are at their busiest
("I sleep five hours a night", panel). Recruit tutors before 20 Dec, or expect slow starts.

If it is a kill: the pivot the evidence points to is selling the same engine to **small coaching centres at a flat
centre price** (the panel's Rs 3,000-5,000/month), or as a feature inside the tools tutors already pay for.

---

## CPO: task list

Owner: product. Goal: real tutors, real batches, a real answer about money, by 15 Jan.

**This week (finale, 13 Dec)**

1. **Use the finale for recruiting, not only for the demo.** Change the deck's "who pays" slide to the batch trial.
   Tell the judges and the audience the honest numbers, and ask the room for tutor introductions.
2. **Call every tutor from the 5-12 Dec outreach.** Ask the follow-up questions in `docs/pitch/TUTOR-OUTREACH.md`
   section 4, plus: "After a free month, would you pre-pay Rs 999 for your batch for month 2?" Write every answer
   down word for word in `founder/interviews.md`.

**Before the sprint (by 14 Dec)**

3. **Pick the beachhead:** one exam pair, one language, one or two cities. Write down roughly how many tutors it holds
   and how you will reach 20 of them (coaching streets, Telegram/WhatsApp teacher groups, YouTube tutors).
4. **Write the go/kill lines above into the pilot doc** (`docs/PILOT.md`), signed off by CPO and CTO.
5. **Rewrite the offer** (`/founder-offer`): named around the tutor's result, with the training wheels, a 30-day free
   whole batch, and a guarantee the CFO can afford (for example: "if fewer than half your batch uses it in month 1,
   month 2 is free").
6. **Rewrite the tutor pitch** (`founder/pitch.md`, `/for-teachers`, the WhatsApp message): the price, the trial, and
   "you approve answers until you trust it". Re-run `/founder-consumer --quick --seed 2026` on the new pitch to see
   which objections drop. A panel only picks what to test; the tutors decide.
7. **Design the parent report:** one page a week that the tutor forwards to parents (topics covered, where the batch
   is stuck, questions answered). The panel says parents decide fees, and this turns the AI into proof of the tutor's
   care rather than a replacement.

**During the sprint (14 Dec to 15 Jan)**

8. **Recruit and onboard 5-8 tutors in the beachhead.** Do the setup for them on a 15-minute call (the panel's
   "my nephew sets it up"); time every setup.
9. **Run the weekly review with each tutor:** wrong answers, inbox load, time saved, what students asked. Track the
   five signals in one sheet every Monday.
10. **Read real competitor reviews:** 1-3 star reviews of Classplus, Teachmint and PW's doubt solver, for tutor-side
    complaints (`founder/competitors.md` section 4 is empty).
11. **Parental consent in the first five minutes:** a student flow that a 16-year-old on a shared phone can finish,
    within the DPDP Rules (verifiable parental consent; most obligations start around May 2027). Get a lawyer's view
    before any paid launch.
12. **Day 30: ask for the pre-payment** for month 2, at Rs 999 for half the tutors and Rs 1,499 for the other half.
    Record yes/no and the reason.
13. **Decide on 15 Jan, against the lines,** and re-run `/founder-cfo` and `/founder-plan` with the real numbers.

**Stop doing:** new twin phases (voice cloning, video avatar, live takeover, developer API), more languages, and
growing Vigya, until the sprint decides.

## CTO: task list

Owner: engineering. Goal: make month 1 trustworthy for a tutor, cheap per student, and measured.
Rules unchanged: work on a `claude/...` branch, no paid services bought without the owner's OK (quotes are fine),
no test data in production.

**This week (finale, 13 Dec)**

1. **Finale readiness only** (`docs/pitch/QA-PREP.md` section 7): vision on, judges' access, a second LLM key,
   warm-up, backup video. Nothing else ships this week.

**Before the sprint (by 14 Dec)**

2. **Meter the real cost per student.** Log speech-in seconds, spoken characters, LLM tokens and the cache hit rate per
   answer, per tutor and per anonymous student. Show "cost per active student this month" in `/admin`. This replaces
   the Rs 30-75 estimate, and it is the number that decides the price.
3. **Training wheels (hold before send).** A per-teacher setting with three levels: "approve every answer",
   "approve only when the AI is unsure", "send at once". Held answers go to the existing inbox (`teacher-inbox.ts`
   already has the answer threads and approve/correct); the student sees "Sent to Sharma Sir to check" with a time
   promise. Approve-after-the-fact exists today; hold-before-send does not.
4. **Hints-first teaching mode.** A per-teacher switch for "hint, then step, then full solution" with a "show me the
   answer" button. `lib/prompts.ts` has no hints-first rule today. Six of 20 panel tutors named copying as their reason
   or their flip.
5. **Photo-optional replica.** Let a tutor create one with no portrait, under their name or their centre's name
   (`portrait` is already optional in `lib/teachers.ts`; check every screen and the share page without it).

**During the sprint (14 Dec to 15 Jan)**

6. **Cut the cost per active student towards Rs 20:** text-first by default for tutor batches (voice one tap away),
   a monthly voice-minute cap per student, shorter spoken summaries, and a higher hit rate on the existing spoken-audio
   cache (`lib/server/tts-cache.ts`). Report the weekly cost from task 2.
7. **The weekly parent report** (CPO task 7): generated from `teacher_events` and student memory, as a page the tutor
   can forward on WhatsApp. No student names; the tutor adds them.
8. **Accuracy measurement per tutor:** the share of answers the tutor approved, corrected or that students reported,
   per week, on the tutor's dashboard and in `/admin`. This is the go/kill line "90% correct".
9. **Peak test:** 40 students asking within 10 minutes, on a low-end Android phone and a weak network, on the current
   vendors. Write down where it queues or fails and what fixing it costs. Then **get written quotes** from the
   speech vendors (Gnani, Sarvam) and a paid LLM tier for concurrency at 10 and 50 tutors. Quotes only, no purchase.
10. **Batch billing, without building payments:** a "batch" plan field and a trial end date on the teacher; the CPO
    collects month 2 by UPI or a payment link manually. Build real payments only after the go decision.
11. **Usage signals for the go/kill sheet:** weekly active students per batch, questions per student, inbox
    turnaround, setup time, in one CSV export from `/admin`.

**Stop doing:** cloned voice, video avatar, live takeover, embed polish and new languages until 15 Jan. Keep
`CLAUDE.md` and `docs/TWIN_PLAN.md` current as these ship.

## What the CEO decides on 15 Jan

Put the five measured signals next to the go/kill lines. Then choose one: **go** (build payments, raise the price
to whatever the tutors pre-paid, widen to a second city), **pivot** (coaching centres at a flat centre price, or a
partnership with a tutor app), or **stop**. Whatever happens, re-run `/founder-cfo` and `/founder-plan` with real numbers,
so the next verdict is computed from tutors, not from a simulated panel.

*The panel is simulated tutors and the numbers are projections, partly on estimates (`cfo-sources.md`). Not
financial, legal or tax advice.*
