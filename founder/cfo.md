# CFO's note (read this first)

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

# Unit economics: Brightor: tutor AI replica, billed per active student per month (Rs)

Every number below comes from the input file. Nothing is looked up or guessed.

## One paid active student-month

| line | per paid active student-month |
| --- | ---: |
| Price | $99.00 |
| Speech + LLM for one typical active student (uses it ~1 day in 3), midpoint of Rs 30-75, paid vendors at Sarvam list prices (docs/ARCHITECTURE.md s7) | -$52.00 |
| The tutor's 10 free students, same cost, spread over ~30 paid students per tutor (10 x 52 / 30) - ESTIMATE | -$17.00 |
| Payment gateway fee, ~2% of Rs 99 - ESTIMATE | -$2.00 |
| **Contribution** (what each paid active student-month leaves to pay the fixed costs) | **$28.00** (28%) |

## The margin that matters

Fixed costs: $43,500 a month (Founder's minimum pay - ESTIMATE, replace with the real number $40,000, Hosting and tools on paid tiers (Vercel Pro, Neon, domain) - ESTIMATE $3,500).

- **Break-even: 1,554 paid active student-months a day.** Below that you lose money every month.
- **Profit margin at your plan** (300 a day): **-118%** of every sale, after every cost.

## Year 1, month by month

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

## What if

| scenario | margin at plan | break-even a day | year 1 profit |
| --- | ---: | ---: | ---: |
| Base plan | -118% | 1,554 | -$475,800 |
| Price -10% | -142% | 2,404 | -$492,135 |
| Volume -20% | -155% | 1,554 | -$485,040 |
| Unit costs +15% | -129% | 2,508 | -$493,372 |

## Red flags

- Year 1 loses money on operations (-$475,800).
- The startup spend is not earned back within year 1.
