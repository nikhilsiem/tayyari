# Product Marketing Context

**Document version:** v1
**Last updated:** 2026-12-17
**Status:** auto-drafted from the repo (README, docs/PRODUCT-RESEARCH.md, docs/PILOT.md). Lines marked TODO need the founder.

## Product Overview
**One-liner:** Vigya, an AI teacher who explains JEE, NEET and Class 9–12 doubts by voice, step by step, in your language.
**What it does:** Students ask a doubt by voice, text or a photo in English, Hindi, Tamil, Telugu, Marathi, Bengali or Kannada (code-mixed speech like Hinglish works). Vigya explains with step-by-step working and formulas on screen and speaks a short summary through a talking photo avatar. A practice bank of 185 original questions has worked solutions.
**Product category:** AI doubt solver / AI tutor for competitive exams (how people search: "JEE doubt solving app", "NEET doubt app in Hindi", "AI tutor for JEE").
**Product type:** Consumer web app (PWA, works in Chrome on Android). Live at https://tayyari-eosin.vercel.app (TODO: custom domain).
**Business model:** Freemium subscription. Prices to test: free tier, ₹49/exam week, ₹149/month, ₹999/year (founder price). UPI.

## Target Audience
**Buyer:** Parents of Class 9–12 / JEE / NEET students in tier-2 and tier-3 India; students 18+ and droppers pay for themselves.
**User:** The student (often 14–18, on a shared or low-end Android phone, studying late at night).
**Influencers:** Coaching teachers, school teachers, education YouTubers and Telegram channel admins.
**Primary use case:** Getting a doubt cleared right now, without a teacher, in the language the student thinks in.
**Jobs to be done:**
- "Explain this question I'm stuck on, the way a teacher would, at 11 pm."
- "Let me ask the 'silly' doubt I'm too embarrassed to ask in class."
- (Parent) "Give my child real help without paying ₹1 lakh for coaching or getting stuck in an EMI."

## Personas
| Persona | Cares about | Challenge | Value we promise |
|---|---|---|---|
| Student 15–18 (user) | Clearing doubts fast, marks, not looking dumb | No teacher at night; English-heavy material | A patient didi-like teacher in Hinglish/Tamil/… any time |
| Parent (buyer) | Results, safety, money | Coaching is expensive; distrust after Byju's | Cheap, no ads, no sales calls, parent in control |
| Dropper 18+ (user + buyer) | Rank, self-study efficiency | Studying alone for a year | Unlimited doubt solving for less than a batch |
| Teacher / coaching owner (channel) | Fewer repetitive doubts, student results | Can't answer 200 doubts a night | Students get doubts solved between classes |

## Problems & Pain Points
**Core problem:** Doubts pile up after lectures and at night; nobody is available to explain them in the student's own language.
**Why alternatives fall short:**
- Coaching (Allen, Aakash, Unacademy): ₹10k–1.8 lakh a year; doubt queues.
- PW / Alakh AI: cheap, but text/image doubt solving, not a voice conversation.
- Doubtnut: pre-recorded videos, no back-and-forth.
- ChatGPT / Gemini: free and voice-capable, but not syllabus-bounded, hand out answers instead of teaching, and slip on numericals.
**Emotional tension:** Fear of asking a "silly" doubt, exam anxiety, guilt about the money parents spend.

## Competitive Landscape
**Direct:** Infinity Learn AINA (voice-first, bundled into its courses), JEET AI (₹1,499/month, Hindi, text), EaseLearn, Edza, YoLearn (voice AI tutors).
**Secondary:** PW Alakh AI, Doubtnut.
**Indirect:** Free ChatGPT/Gemini, YouTube teachers, asking friends on WhatsApp/Telegram.

## Differentiation
- Talks like a teacher, in 7 Indian languages, keeping English technical terms ("velocity", "mole concept").
- Shows proper working and formulas on screen while she speaks.
- Grounded in NCERT-aligned notes and the syllabus (TODO: subject-expert review before claiming "verified").
- A tenth of the price of an AI-tutor subscription such as JEET AI.
- Trust: no ads, no sales calls, no EMIs, parent-first sign-up for under-18s.

## Objections & Anti-Personas
- "ChatGPT is free." → Vigya teaches hints-first in your language and stays in your syllabus; try one doubt side by side.
- "Will AI give wrong answers?" → Every answer has a report button; we fix reported answers. Don't overclaim accuracy.
- "Is my child's data safe?" → No ads, no selling data, parent signs up, delete on request.
**Anti-personas:** Students who want a full live-class course; anyone wanting answers to copy for homework without learning; ad-funded "free forever" seekers.

## Switching Dynamics
**Push:** Stuck at night, expensive coaching, embarrassment in class.
**Pull:** Voice in mother tongue, instant, cheap.
**Habit:** YouTube, asking friends, PW app already installed.
**Anxiety:** AI accuracy, privacy, "another app that will call me for sales".

## Customer Language
**Use:** doubt, doubt clear karna, concept, numerical, "samajh nahi aaya", didi, NCERT, PYQ, mock, dropper, rank.
**Avoid:** "revolutionary", "AI-powered learning platform", "guaranteed rank", "100% accurate", pressure or fear marketing aimed at kids.
TODO: collect verbatim phrases from the `pain` answers on /beta and pilot feedback.

## Brand Values (candidates, founder to confirm)
- **No sales calls, ever.** Cost: no outbound telesales funnel. Enforced: TODO.
- **Parents decide for under-18s.** Cost: slower signups; we turn away kids who come alone. Enforced: /beta refuses under-18 signups (components/BetaSignup.tsx).
- **No ads to children.** Cost: no paid ads targeting under-18s and no ad trackers. Enforced: privacy note; TODO analytics policy.

## Brand Voice
Warm, patient elder sibling ("didi"), plain words, Hinglish where natural, never pushy. Lines from the product: "Your doubt, explained by voice, in your language." "No fear of asking a 'silly' doubt."

## Proof Points
TODO: pilot numbers (students, answers per student per week, % reported answers), first testimonials (with parent consent).

## Goals
**Primary goal:** Validate willingness to pay before building payments.
**Key conversion:** /beta signup with a paid price chosen → ₹99 refundable founder deposit.
**Success bar (first 30 days):** 500 adult signups, ≥40% choosing a paid price, ≥20 deposits (≥3% of signups).

## Learnings
(empty, add dated entries as campaigns run)
