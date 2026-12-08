# Brightor (repo: tayyari)

- What it is: a voice-first AI tutor for Indian JEE, NEET and Class 9-12 students in which any independent tutor or coaching teacher can create an "AI replica" of themselves (their photo, a chosen Indian voice, their notes, their teaching style, their rules) that their own students can call or chat with at any hour, in English, Hindi/Hinglish, Tamil, Telugu, Marathi, Bengali or Kannada.
- Who it is for: the payer is the independent private tutor or small coaching-centre teacher in India who teaches 1 batch of 20-60 JEE/NEET/board students at a time and answers doubts on WhatsApp at night; the user is their student (15-18, mostly on a shared or low-end Android phone). Students without a tutor get the built-in AI tutor "Vigya", free up to a daily cap.
- What it sells, at what price: the tutor's AI replica plus a dashboard of what students asked, an inbox for questions the AI could not answer, review/correct tools and a batch join code. Price to test: free up to 10 students, then Rs 99 per active student per month for independent tutors; Rs 69 per student per month for institutes (500+ students, yearly). Students: free with a daily cap.
- Where and how: a web app (PWA, no install), Next.js on Vercel Mumbai. Go-to-market is through tutors: a tutor shares one link in their batch's WhatsApp group, so there is no paid acquisition per student. Start with ~10 tutors in 3 states (Hindi belt, Tamil Nadu, Maharashtra).
- Budget and constraints: solo/very small founding team; the owner's rule is "no paid services yet", built entirely on free tiers (Groq LLM, Gnani speech, Neon Postgres). No payments live yet; the owner is "not ready for payments". Presenting at a national hackathon finale (Wispr-judged) on 13 Dec 2026. Under-18 users mean India's DPDP Rules (verifiable parental consent) apply, with most obligations commencing ~May 2027.

## Where things stand (from the repo docs, December 2026)

- Built and live on `main`: voice, text and photo tutoring in 7 languages; multi-teacher with house tutors; teacher twins phases 1-9 (knowledge cards from an interview and notes, fact/contradiction checks, inbox handoff "I'll check with your teacher", review and correct, batch access, consent declaration, practice/viva mode, website embed); teacher dashboards; per-student memory; phone OTP login; 360+ unit tests.
- Traction: 30 pilot access codes were issued to students, but as of 4 Dec the only real usage was the team's own testing (63 answers on the demo code). Students did not come on their own; that is why the teacher-led model was built. Tutor outreach (goal: 3-5 real tutors) runs 5-12 Dec; results unknown at the time of writing.
- Cost per student (team's own model, Sarvam list prices as reference): a daily voice user costs Rs 90-230/month; a typical student using it one day in three Rs 30-75/month. Claimed gross margin at Rs 99: ~70% typical, ~20% worst case. A 30-answer daily cap limits heavy users.
- Scale blocker: free-tier vendor limits (Gnani allows one active request per account; Groq free ~1,000 requests/day vs ~94,000 needed at 10k DAU).
- Not built: teacher's cloned voice, video avatar from the teacher's own video, live teacher takeover, payments.

## Competitive context the founder has already gathered (docs/PRODUCT-RESEARCH.md, Nov 2026; secondary sources)

- PhysicsWallah sells full JEE/NEET batches mostly at Rs 2,199-5,799 per year and bundles "Alakh AI" doubt solving free; it is the mass-market price anchor.
- ChatGPT Go (Rs 399/month) was free for 12 months to Indian users from Nov 2025; Gemini AI Pro is free for students. Both have voice modes. The founder calls "free ChatGPT/Gemini" the biggest real competitor.
- Voice and vernacular AI tutors are multiplying in 2026: Infinity Learn AINA (voice-first, 10 languages, bundled), JEET AI (Rs 1,499/month), EaseLearn (free, voice), Edza, YoLearn (voice, 22 languages).
- On the teacher side, "digital twin" products for creators/teachers exist (e.g. TwinCafe).
- Home tuition in India costs a family Rs 2,000-10,000 per month (founder's figure); the tutor would add Rs 99 per student to their fee.
- Founder's stated pitch: "Any teacher can create an AI version of themselves, and their students can study with that teacher by voice, in their own language, at any hour."
