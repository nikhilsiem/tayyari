# Brightor (repo: tayyari) · Business plan

**Verdict: Not yet**

- ✓ Each paid active student-month earns $28.00 before fixed costs (28% contribution).
- ✗ Year 1 operating LOSS: $475,800.
- ✗ 0 of 20 simulated buyers buy (0%, the bar is 25%).

| key number | |
| --- | ---: |
| Price | $99.00 a paid active student-month |
| Profit margin at plan | -118% per paid active student-month |
| Break-even | 1,554 paid active student-months a day |
| Year 1 operating profit | $-475,800 |
| Startup spend | $40,500 |
| Cash needed before it pays for itself | $516,300 |
| Startup money earned back | not in year 1 |
| Buyer panel | 0 buy · 20 pass |

## The idea

- What it is: a voice-first AI tutor for Indian JEE, NEET and Class 9-12 students in which any independent tutor or coaching teacher can create an "AI replica" of themselves (their photo, a chosen Indian voice, their notes, their teaching style, their rules) that their own students can call or chat with at any hour, in English, Hindi/Hinglish, Tamil, Telugu, Marathi, Bengali or Kannada.
- Who it is for: the payer is the independent private tutor or small coaching-centre teacher in India who teaches 1 batch of 20-60 JEE/NEET/board students at a time and answers doubts on WhatsApp at night; the user is their student (15-18, mostly on a shared or low-end Android phone). Students without a tutor get the built-in AI tutor "Vigya", free up to a daily cap.
- What it sells, at what price: the tutor's AI replica plus a dashboard of what students asked, an inbox for questions the AI could not answer, review/correct tools and a batch join code. Price to test: free up to 10 students, then Rs 99 per active student per month for independent tutors; Rs 69 per student per month for institutes (500+ students, yearly). Students: free with a daily cap.
- Where and how: a web app (PWA, no install), Next.js on Vercel Mumbai. Go-to-market is through tutors: a tutor shares one link in their batch's WhatsApp group, so there is no paid acquisition per student. Start with ~10 tutors in 3 states (Hindi belt, Tamil Nadu, Maharashtra).
- Budget and constraints: solo/very small founding team; the owner's rule is "no paid services yet", built entirely on free tiers (Groq LLM, Gnani speech, Neon Postgres). No payments live yet; the owner is "not ready for payments". Presenting at a national hackathon finale (Wispr-judged) on 13 Dec 2026. Under-18 users mean India's DPDP Rules (verifiable parental consent) apply, with most obligations commencing ~May 2027.

### Where things stand (from the repo docs, December 2026)

- Built and live on `main`: voice, text and photo tutoring in 7 languages; multi-teacher with house tutors; teacher twins phases 1-9 (knowledge cards from an interview and notes, fact/contradiction checks, inbox handoff "I'll check with your teacher", review and correct, batch access, consent declaration, practice/viva mode, website embed); teacher dashboards; per-student memory; phone OTP login; 360+ unit tests.
- Traction: 30 pilot access codes were issued to students, but as of 4 Dec the only real usage was the team's own testing (63 answers on the demo code). Students did not come on their own; that is why the teacher-led model was built. Tutor outreach (goal: 3-5 real tutors) runs 5-12 Dec; results unknown at the time of writing.
- Cost per student (team's own model, Sarvam list prices as reference): a daily voice user costs Rs 90-230/month; a typical student using it one day in three Rs 30-75/month. Claimed gross margin at Rs 99: ~70% typical, ~20% worst case. A 30-answer daily cap limits heavy users.
- Scale blocker: free-tier vendor limits (Gnani allows one active request per account; Groq free ~1,000 requests/day vs ~94,000 needed at 10k DAU).
- Not built: teacher's cloned voice, video avatar from the teacher's own video, live teacher takeover, payments.

## Summary

> **Next steps, the CPO and CTO task lists, and the go/kill lines: see `decision.md`.**

**Brightor lets an Indian tutor give their own JEE/NEET/board students an AI replica of themselves that answers doubts by voice, from the tutor's notes, in seven languages, and hands what it cannot answer back to the tutor.** The tutor pays (planned Rs 99 per active student per month); the student uses it.

**Verdict: Not yet** (computed by `compile.py`). Each paid student earns Rs 28 before fixed costs, but year 1 loses about **Rs 4.76 lakh** at the planned ramp, break-even needs **~1,550 paid students a month (~52 tutors)**, and **0 of 20 simulated tutors buy** at Rs 99 (bar: 25%).

**What has to change, and which skill changes it:**
1. **The price structure** (`/founder-pricing`): per-student billing is the wrong shape. Tutors think in batches; test a flat Rs 999-1,499 per batch after a 30-day whole-batch trial.
2. **The cost per active student** (`/founder-cfo`): from Rs 52 to ~Rs 20 (text-first, cached audio, capped voice), or no price tutors accept can make money.
3. **The offer** (`/founder-offer`): it must answer trust first. 12 of 20 passed on trust: "a wrong answer in my name, and parents blame me". The flips they asked for are already half-built: approve-before-send, hints instead of final answers, run without the photo, a month on my own students first.

**Board and panel agree** that there is no proof yet (no real tutor, no payment), that trust and accuracy are the tutor's risk, and that the price and cost model does not hold. **They disagree** on distribution: the board's best hope is "one link in the WhatsApp group"; the panel shows tutors will open that link for free (nearly all 20 would try the free 10 students) but not pay for it.

**Biggest risk:** Brightor's wrong answer becomes the tutor's reputational problem. Plan: approve-before-send for the first month, "I'll check with your teacher" as the default on low confidence, and a measured error rate on each tutor's own students before asking them to pay.

**What the founder needs to start:** not money yet. Three to five real tutors on a free 30-day batch trial, with the success line written before it starts (e.g. 3 of 5 pre-pay month 2 by UPI). Cash at the current plan would be ~Rs 5.2 lakh in year 1, mostly founder time.

**The one thing to do this week:** the finale is 13 Dec, but the real test is not the demo. Call the tutors from the 5-12 Dec outreach and ask each one the panel's question with real money: "After a free month, would you pre-pay Rs 999 for your batch for month 2?" Write down every answer word for word.

*The panel is simulated tutors and the numbers are projections built partly on estimates (marked in `cfo-sources.md`); real tutors and real vendor quotes confirm them. Not financial, legal or tax advice.*

## What the board said

**Vote: 3 fund if, 0 fund, 0 pass. Average score 4.3 / 10** (Offers 4, Monopoly 4, Product 5).
Memos: `board/offers.md`, `board/monopoly.md`, `board/product.md`.

### Risks more than one member raised (most dangerous first)

1. **No real usage, no payment (all three).** The student-first pilot (30 codes) produced zero use outside the team. The tutor-led model is a hypothesis; outreach results (5-12 Dec) are unknown; payments are not live, so the Rs 99 price has never been tested.
2. **Unit cost against price, on free tiers that break (all three).** The founder's own model puts a daily voice user at Rs 90-230/month against Rs 99. Gnani allows one active request per account and Groq ~1,000 requests/day, so the 11 pm peak, when a batch asks at once, is the moment it is most likely to fail.
3. **Trust and accuracy are the tutor's risk, not Brightor's (Offers, Product).** A wrong answer in the tutor's name before an exam damages the tutor. Nothing yet measures the replica's error rate on a tutor's own notes.
4. **The difference is thin against free and bundled AI (Monopoly, Offers).** ChatGPT/Gemini voice, PW's bundled Alakh AI and new vernacular voice tutors cover the student; "the tutor's persona and notes on a third-party LLM" is incremental and copyable.
5. **Too much product (Product, Monopoly).** 7 languages, 3 exam tracks, Vigya, embed, viva, 9 twin phases, before one path is proven excellent.

### Where the board disagreed

- **Is distribution a strength?** Monopoly and Offers call the "one link in a WhatsApp group" channel the best thing about the idea; Product says it is only a strength once a real batch has been seen to use it. All agree it is untested.
- **Vigya.** Product wants Vigya cut from the pilot (it drags Brightor into the free-ChatGPT fight). Offers sees it as a harmless free tier. Monopoly did not weigh in.
- **Price.** Offers asks whether Rs 199 with done-for-you setup would sell better than Rs 99; Monopoly wants a positive margin at Rs 69-99 first.

### Conditions (the checklist for the rest of the pack)

- [ ] **C1. Real tutors, real batches:** at least 3 tutors outside the team's circle run a live batch for 3-4 weeks; report weekly active students per batch, questions per student, the share of answers the tutor marks correct, inbox turnaround. Success thresholds set *before* the pilot. (Launch; consumer panel only simulates this.)
- [ ] **C2. Money changes hands:** at least one tutor pays or signs a pre-paid commitment at a stated price. (Pricing, Launch.)
- [ ] **C3. Unit economics on paid vendors:** cost per active student, with paid speech and LLM, clearly below the price for a daily voice user; or a price/cap design that fixes it. (CFO.)
- [ ] **C4. One beachhead:** one exam, one language region, one city, with the number of tutors in it sized. (Competitors, Marketing.)
- [ ] **C5. Prove the moat:** the replica answers a tutor's students better than free ChatGPT/Gemini on their real questions, and improves with corrections. (Real test; not simulable.)
- [ ] **C6. Peak-moment reliability:** a batch asking at once works on target phones and networks, or its paid cost is in the margin. (Ops, CFO.)
- [ ] **C7. Near-zero tutor effort and a guarantee:** done-for-you setup and an affordable usage or money-back guarantee, offer named around the tutor's result (evenings back, a report for parents). (Offer.)
- [ ] **C8. Seams designed:** consent inside the first five minutes; no dead end when the AI does not know or voice fails. (Ops, Product.)

### The strongest version the board can see

Not "an AI tutor for Indian students", and not yet "any teacher can clone themselves". The strongest version is narrower: **a night-time doubt line for one kind of tutor**, say Hindi-medium JEE physics tutors in one city, that answers from the tutor's own notes, hands what it cannot answer to the tutor's inbox, and sends the tutor (and the parents) a weekly report of where the batch is stuck. Sold as "get your evenings back and show parents what their child asked", set up for the tutor by the team in one call, priced so a daily voice user is still profitable, with Vigya kept out of the pilot. This differs from the current pitch in three ways: one segment instead of seven languages and three exams, the tutor's result instead of the replica technology, and the parent report as part of the product.

## The competition

Two buyers, two maps. **The tutor pays** (Rs 99/student/month), so the tutor-side map matters most. **The student uses it**, and their alternatives decide whether a batch keeps using the replica after week one. Sources: `competitors.csv` (every row linked) and `docs/PRODUCT-RESEARCH.md` (Nov 2026). Prices are from secondary listings that often disagree; marked where so.

### 1. The table, most direct first

| Competitor | Type | Comparable price | What it is |
|---|---|---|---|
| Delphi | direct, teacher side, global | free tier; paid ~US$29-299/month (listings disagree) | AI clone of an expert trained on their content; can be gated to paying students ([source](https://creatoreconomytools.com/tool/delphi)) |
| MAYA (Kalorex) | direct, one institution | not public | AI clone + avatar of one Gujarat educationist ([press release](https://theprint.in/ani-press-releases/pioneering-ai-clone-and-educational-avatar-maya-marks-its-first-anniversary/2142550)) |
| TwinCafe | direct, teacher side | not found | named in the founder's docs; **no public page found by search today**: check the founder's own link |
| Classplus | indirect: the tool tutors already pay for | Rs 19,999-31,999/year + GST (one listing) | branded app: classes, tests, notes, fee receipts ([source](https://www.capterra.co.uk/software/208852/class-plus)) |
| Teachmint | indirect: tutor tool | conflicting | class management, AI smart board ([source](https://capterra.com/p/163105/Teachmint/)) |
| PW + Alakh AI | indirect, student side | Rs 2,199-5,799/year batch, AI bundled | the mass-market anchor ([source](https://inc42.com/buzz/physics-wallah-rolls-out-ai-education-suite-garners-1-5-mn-users)) |
| Infinity Learn AINA | indirect, student side | bundled | voice-first, 10 languages ([source](https://www.tribuneindia.com/news/business/infinity-learn-unveils-aina-indias-first-voice-first-ai-powered-mentor-to-revolutionize-exam-preparation)) |
| JEET AI | indirect, student side | from Rs 1,499/month | Hindi-first JEE AI tutor ([source](https://www.outlookbusiness.com/spotlight/news-wire/jeet-ai-launches-indias-first-ai-tutor-that-goes-beyond-answers-to-actually-teach)) |
| EaseLearn AI | indirect, student side | free / Rs 199 (unverified) | voice AI classroom, Indian languages ([source](https://www.tribuneindia.com/news/business/indias-first-ai-classroom-that-refuses-to-move-on-until-you-understand-and-its-free/)) |
| ChatGPT / Gemini | substitute | Rs 0 (Go free year for Nov 2025 sign-ups; Gemini Pro free for students) | general voice assistants ([1](https://techcrunch.com/2025/10/27/openai-offers-free-chatgpt-go-for-one-year-to-all-users-in-india), [2](https://yourstory.com/ai-story/google-gemini-ai-pro-free-indian-students)) |
| **The tutor on WhatsApp** | substitute, and the real incumbent | Rs 0 extra | the tutor answers doubts personally at night |

### 2. Price range

- **Student side:** Rs 0 (ChatGPT, Gemini, bundled AI) to Rs 1,499/month (JEET AI); median around **Rs 0-199/month**. An AI doubt-solver on its own is close to free in this market.
- **Tutor side:** a tutor who pays for software today pays roughly **Rs 20,000-32,000 a year for a whole institute** (Classplus, one listing), that is Rs 1,700-2,700/month flat. Brightor at Rs 99/student is **Rs 1,980-5,940/month for a batch of 20-60**, i.e. at or above what a coaching institute pays for its entire app. This is the most important price fact in this file.

### 3. Positioning map (text)

Axes that matter to the tutor: **how much it is "mine"** (my name, notes, rules, my students) vs **how much it costs me per month**.

```
                    mine (my name, notes, students)
                                 |
         MAYA (one-off, custom)  |   Brightor (Rs 99 x students)
         Delphi (global, US$)    |
  cheap -------------------------+------------------------- expensive
         WhatsApp (Rs 0, my time)|   Classplus (Rs ~2k/month flat,
                                 |    my brand, no AI doubts)
         ChatGPT / Gemini / PW AI|
                                 |
                    not mine (generic, student's own app)
```

### 4. What their customers complain about

**Not researched in this pass (thin).** Review reading (1-3 star reviews of Classplus, Teachmint, PW's AI, Delphi) was not done; no complaint themes are claimed here. Do this before `/founder-offer`: the tutor-side complaints about Classplus/Teachmint are the best source of real objections.

### 5. The gap

There is a gap, but it is narrower than the pitch: **no Indian product found sells a tutor an AI that answers *their* batch's doubts from *their* notes in Indian languages, and hands the rest back to them.** Global clone tools (Delphi) are priced in dollars, English-first and not exam-grounded; Indian tutor tools (Classplus, Teachmint) run classes and fees but do not answer doubts; student AI tutors bypass the tutor. Evidence of demand for this gap is **absent**, not negative: nobody has shown tutors want it, including Brightor.

### 6. The threat: who copies fastest

1. **Classplus / Teachmint** already own the tutor relationship, the branded app and the billing. Adding "AI doubts from your uploaded notes" is a feature for them, sold into an existing subscription. This is the most dangerous copier, and it was missing from the founder's research.
2. **PW** could give its own teachers twins, but it does not serve independent tutors (they are its competitors).
3. **Delphi-style clone tools** could add Indian languages and pricing.

## The buyer panel

**0 buy · 20 pass** (0% buy) out of 20 simulated buyers. Seed 2026, so the same cards can be dealt again.

These are simulated buyers, not customers. Use this to find objections and weak spots, then confirm the big ones with real people before you spend.

### By segment

| group | buyers | buy rate |
| --- | ---: | ---: |
| Home tutor for Class 9-12 boards, 10-25 students, teaches from home | 6 | 0%  (thin) |
| Owner-teacher of a small coaching centre with 60-300 students and 2-6 teachers | 5 | 0%  (thin) |
| Independent JEE/NEET tutor with one or two batches of 20-60 students | 7 | 0%  (thin) |
| Teacher at a coaching chain or school who also tutors a private batch on the side | 2 | 0%  (thin) |

### By buying behaviour

| group | buyers | buy rate |
| --- | ---: | ---: |
| Already pays for a tutor app | 2 | 0%  (thin) |
| Night-time WhatsApp doubt answerer | 5 | 0%  (thin) |
| Tech-wary | 3 | 0%  (thin) |
| Building a YouTube following | 2 | 0%  (thin) |
| Protective of reputation | 3 | 0%  (thin) |
| Fee-sensitive, passes every cost to parents | 3 | 0%  (thin) |
| Early adopter of AI tools | 2 | 0%  (thin) |

### By income

| group | buyers | buy rate |
| --- | ---: | ---: |
| under $585,000 | 6 | 0%  (thin) |
| $585,000 to $1,368,000 | 7 | 0%  (thin) |
| $1,368,000 and up | 7 | 0%  (thin) |

### Why they pass

| reason | buyers | in their words |
| --- | ---: | --- |
| trust | 12 | "My students pay me because I answer them myself, even at 11 pm. An AI copy of me handing out answers turns doubts into copying, and at Rs 99 a head for 15 more kids that is about Rs 1,500 a month out of my pocket. I might put the free 10 on it to see, but I would not pay." (P002) · "If my students can ask an AI copy of me at 10 pm, sooner or later the parents will ask why they are paying me Rs 2,000 a month. Besides, I already answer doubts on WhatsApp myself, and I am not going to make a voice clone and upload all my notes onto some new app." (P004) |
| price | 5 | "With around 150 students, Rs 99 each is about Rs 15,000 a month from my own pocket, because parents will not pay extra for this. I might try the free 10 students, but I would not pay for the whole centre, and putting it in front of my YouTube viewers at per-student pricing would ruin me." (P005) · "At Rs 99 a head, 40 students costs me about Rs 3,000 a month, and I'd have to raise fees to cover it when I'm already pricing against PW and the centre down the road. Parents won't pay extra for an AI, and I'm not eating it myself. I might play with the free 10 seats, but I wouldn't pay." (P011) |
| habit | 1 | "I already pay for Classplus and my students already struggle with one app; adding another link and paying Rs 99 for each student over ten would cost me around Rs 1,500 a month, and that comes out of a Rs 40,000 monthly income. Maybe I'd test the free ten-student version, but I wouldn't pay." (P001) |
| values | 1 | "My students already try to get the answer without doing the working; an AI that answers at 10 pm in my voice will become their homework machine, and if their marks drop, parents blame me, not the app. I already pay for Classplus, and in exam season I don't have time to review what an AI said in my name." (P003) |
| quality | 1 | "My JEE/NEET doubts are blurry photos of numericals and derivations, and if an AI with my name and face gives a wrong method at 11 pm, it's my reputation that takes the hit, not theirs. At most I'd try the free 10-student version quietly; paying Rs 99 for each of my 40-50 kids is around Rs 3,000-4,000 a month, which is a big chunk of what I earn from one batch." (P008) |

### Why they buy

| reason | buyers | in their words |
| --- | ---: | --- |

### What would flip a no

- If it worked inside WhatsApp itself or plugged into Classplus, so no new link, and stayed under about Rs 30 per student, I'd try it.
- If it made students try the step themselves first, giving hints instead of the full answer, and I could see it actually cut my late-night doubts in half on the free 10 students.
- If it guided them step by step with hints and never just gave the final answer, and if it worked inside Classplus instead of being one more thing to manage, I would try the free 10 with one batch.
- If another tutor I know, from my own area, uses it for a few months, his students stay and he takes on more batches, and my nephew sets it up for me, then I would try it on the free 10 students.
- A flat monthly price for the whole centre, around Rs 3,000-5,000, or a free tier big enough that my YouTube students can use it and I only pay when it actually brings me paid admissions.
- Let me run it without my photo and voice, with every answer held for my approval until I trust it, and let me see it handle a month of my own students' real doubts with no wrong answers first. Another tutor I know using it without parent complaints would also help.
- A month on the free tier where it solves my students' real doubt photos correctly and genuinely cuts my 10 pm WhatsApp load in half, with pricing I can pass to parents as a small add-on.
- If I run it free on 10 students for a month and it gets almost all the photo numericals right in my method, and the price is low enough that I can add it into my fees without students complaining (around Rs 30-40 per student).
- Seeing it on my own private batch for a month, free, with almost no wrong answers and only a few doubts landing in my inbox, so I know it saves me time instead of creating review work.
- Proof from other tutors that it kept their students enrolled and cut their late-night WhatsApp load, plus a clear written promise that my notes and the student answers stay mine and are never used for anyone else.
- If it guided students step by step with hints instead of giving the final answer, and a flat monthly price for my whole batch around Rs 1,000-1,500 that I could absorb without touching fees.
- A month on the free tier where its answers are mostly right and my late-night WhatsApp doubts clearly drop. Even then I'd want a flat batch price of around Rs 1,500 a month, or a way to add it to the fee parents pay.

20 buyers gave all four price answers. Run founder-pricing's van_westendorp.py on the answers folder.

## Pricing

Inputs: `pricing-curve.md` (20 simulated tutors' four price answers, Rs per active student per month; the tool prints "$" but every answer is in Rs), `competitors.md`, `numbers.json` / `cfo.md`.

### 1. The price, and why

**Do not launch at Rs 99 per student. Test a flat batch price instead: Rs 1,499 a month for a batch of up to 40 students (about Rs 37 a student), with a 30-day free trial on the whole batch.**

- **Buyers:** the panel's acceptable range is **Rs 20-80** per student; the point of least resistance is ~Rs 20 and the indifference point ~Rs 40. Rs 99 is **above the whole range**; for 7 of 20 tutors it is exactly their "too expensive" answer. Rs 37 sits just under the indifference point.
- **Structure, not only level:** 8 of 20 tutors objected to *per-student* billing specifically ("Rs 15,000 a month for my centre", "Rs 3,000 for my batch"). Four named a flat batch/centre price unprompted: Rs 500-1,000, Rs 1,000-1,500, ~Rs 1,500 per batch; Rs 3,000-5,000 per centre.
- **Competitors:** a coaching institute pays roughly Rs 20,000-32,000 a year (Rs 1,700-2,700 a month) for its *whole* Classplus app (one listing). A batch price above that for one feature will not hold. Student-side AI is Rs 0-199/month.
- **Margin (from the CFO tool):** at today's unit cost (Rs 52 per typical active student + Rs 17 for the free students), **any price inside the buyers' range loses money per student** (Rs 49: contribution -Rs 22). Rs 1,499 per 40 students (Rs 37 each) works **only if the cost per active student falls to about Rs 20 or below**: text-first by default, cached audio, voice capped per student. That cost target is a condition, not a fact; measure it in the pilot.

### 2. The ladder

| Rung | Price (to test) | Who | Reason to step up |
|---|---|---|---|
| Trial | Rs 0 for 30 days, whole batch | every tutor | the panel's universal "flip": a month on my own students first |
| Batch | Rs 1,499/month, up to 40 students, text + capped voice | independent tutor | evenings back; weekly "where my batch is stuck" report |
| Centre | Rs 3,999/month, up to 4 teachers / 200 students | small coaching centre (panel: Rs 3,000-5,000) | one bill, per-teacher replicas, report per batch |

### 3. The opening offer

"Founding tutors": the first 20 tutors who keep the trial running for 30 days lock in the Batch price for 12 months. A real end (the first 20), no fake "was" price.

### 4. What to test with real tutors

Two prices, same offer: **Rs 999 vs Rs 1,499 a batch/month**, each to ~10 tutors after their free month, asked as a UPI pre-payment for month 2 (not "would you pay"). Also ask 5 of them the per-student version at Rs 49 to compare structures. Success line, set before: at least 3 of 10 pay for month 2 at either price.

### 5. The panel's price objections, word for word (top three)

1. "Rs 99 each is about Rs 15,000 a month from my own pocket, because parents will not pay extra for this." (P005)
2. "At Rs 99 a head, 40 students costs me about Rs 3,000 a month, and I'd have to raise fees to cover it when I'm already pricing against PW and the centre down the road." (P011)
3. "Paying Rs 99 for each of my 40-50 kids is around Rs 3,000-4,000 a month, which is a big chunk of what I earn from one batch." (P008)

Simulated tutors pick what to test; they are not proof of what real tutors pay.

## The numbers

All amounts are **rupees**; the tool prints "$". One "unit a day" here means **one paid active student in a month** (`days_per_month: 1`).

- **The margin:** each paid student at Rs 99 leaves **Rs 28** (28%) after speech/LLM (Rs 52, the midpoint of the repo's own Rs 30-75 estimate at paid list prices), the tutor's 10 free students spread over the paid ones (Rs 17) and payment fees (Rs 2). With an estimated Rs 43,500 a month of fixed costs (mostly a Rs 40,000 founder pay, an estimate), **break-even is about 1,550 paid students a month, i.e. ~52 tutors with 30 paying students each.** The plan's 300 paid students by month 12 gives a margin of -118% and a **year-1 operating loss of about Rs 4.76 lakh**; cash needed before it pays for itself ~Rs 5.2 lakh.
- **The line to watch: the cost per active student, not the price.** The panel's acceptable range is Rs 20-80. At today's cost, any price in that range loses money on *every* student (Rs 49: contribution -Rs 22). The free-10-students tier alone costs Rs 17 per paid student. Run: `unit_economics.py founder/numbers.json --price 49`.
- **Cash:** about Rs 5.2 lakh in year 1 at this ramp, almost all of it the founder's own time. Founder pay of 0 would shrink this, but it is not a business plan; put the real number in `numbers.json`.
- **Three ways to improve the margin (each computed, not guessed):**
  1. **Cut the cost per active student from Rs 52 to ~Rs 20** (text-first by default, cached spoken audio, voice minutes capped per student): at Rs 49, contribution goes from -Rs 21 to +Rs 21; break-even ~2,040 paid students (~68 tutors).
  2. **Shrink or time-limit the free tier:** 10 free students per tutor forever costs Rs 17 of every Rs 99. A 30-day whole-batch trial instead removes that line after month 1: contribution at Rs 99 goes from Rs 28 to ~Rs 45 (break-even ~970 paid students).
  3. **Flat batch price** (Rs 1,499 per 40 students ≈ Rs 37 each): viable only with lever 1; at the target cost, contribution ~Rs 10-17 per student. Thin; volume or the Centre rung has to carry it.
- **Board's money conditions:** C3 (unit economics on paid vendors, positive for a daily voice user) is **not met**: a daily voice user costs Rs 90-230 (repo's figure) against Rs 99. C6 (peak reliability costed in) is **not met**: paid concurrency for speech has no public price.

Not financial, tax or legal advice. GST at 18% on software is charged on top of these pre-tax prices; an accountant should check the structure, payroll and tax before money moves.

---

## Unit economics: Brightor: tutor AI replica, billed per active student per month (Rs)

Every number below comes from the input file. Nothing is looked up or guessed.

### One paid active student-month

| line | per paid active student-month |
| --- | ---: |
| Price | $99.00 |
| Speech + LLM for one typical active student (uses it ~1 day in 3), midpoint of Rs 30-75, paid vendors at Sarvam list prices (docs/ARCHITECTURE.md s7) | -$52.00 |
| The tutor's 10 free students, same cost, spread over ~30 paid students per tutor (10 x 52 / 30) - ESTIMATE | -$17.00 |
| Payment gateway fee, ~2% of Rs 99 - ESTIMATE | -$2.00 |
| **Contribution** (what each paid active student-month leaves to pay the fixed costs) | **$28.00** (28%) |

### The margin that matters

Fixed costs: $43,500 a month (Founder's minimum pay - ESTIMATE, replace with the real number $40,000, Hosting and tools on paid tiers (Vercel Pro, Neon, domain) - ESTIMATE $3,500).

- **Break-even: 1,554 paid active student-months a day.** Below that you lose money every month.
- **Profit margin at your plan** (300 a day): **-118%** of every sale, after every cost.

### Year 1, month by month

| month | paid active student-months a day | revenue | profit | cumulative (after $40,500 startup) |
| ---: | ---: | ---: | ---: | ---: |
| 1 | 0 | $0 | -$43,500 | -$84,000 |
| 2 | 0 | $0 | -$43,500 | -$127,500 |
| 3 | 30 | $2,970 | -$42,660 | -$170,160 |
| 4 | 60 | $5,940 | -$41,820 | -$211,980 |
| 5 | 90 | $8,910 | -$40,980 | -$252,960 |
| 6 | 120 | $11,880 | -$40,140 | -$293,100 |
| 7 | 150 | $14,850 | -$39,300 | -$332,400 |
| 8 | 180 | $17,820 | -$38,460 | -$370,860 |
| 9 | 210 | $20,790 | -$37,620 | -$408,480 |
| 10 | 240 | $23,760 | -$36,780 | -$445,260 |
| 11 | 270 | $26,730 | -$35,940 | -$481,200 |
| 12 | 300 | $29,700 | -$35,100 | -$516,300 |

- **Year 1 operating profit: -$475,800** on $163,350 of revenue.
- After the $40,500 startup spend: -$516,300.
- Startup money earned back: not within year 1.
- Cash you need before it pays for itself: **$516,300**.

### What if

| scenario | margin at plan | break-even a day | year 1 profit |
| --- | ---: | ---: | ---: |
| Base plan | -118% | 1,554 | -$475,800 |
| Price -10% | -142% | 2,404 | -$492,135 |
| Volume -20% | -155% | 1,554 | -$485,040 |
| Unit costs +15% | -129% | 2,508 | -$493,372 |

### Red flags

- Year 1 loses money on operations (-$475,800).
- The startup spend is not earned back within year 1.

## Not done yet

- The offer: run /founder-offer
- Marketing: run /founder-marketing
- Brand: run /founder-brand
- Operations: run /founder-ops
- Launch plan: run /founder-launch

_The panel is simulated buyers and the numbers are projections from your inputs. Confirm demand with real customers and costs with real quotes before you spend. Not financial, legal or tax advice._
