# Summary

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
