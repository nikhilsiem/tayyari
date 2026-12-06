# Finale Q&A prep (13 Dec 2026)

The judges are Wispr leadership, AI founders and investors. Answer in 20-30 seconds: **the answer first, then one number,
then stop.** If you don't know, say "I don't know yet; here is how we'll find out". A confident wrong number costs more than
an honest "not yet".

Numbers below come from the repo: `docs/ARCHITECTURE.md`, `docs/ROUTER.md`, `docs/MULTI-TEACHER-PLAN.md`, the pilot database
(checked 4 Dec). Re-check the ones marked ⟳ on 12 Dec.

---

## 1. The hard ones (practise these out loud first)

**"How many users do you have?"** ⟳
> Honest answer as of 4 Dec: 30 pilot access codes were issued, but the only real usage so far is our own testing (63
> answers, all on the demo code). Say it straight, then say what changed: "Students didn't come on their own. That is why we
> built the teacher side: a teacher brings a whole batch through one WhatsApp link." Then give the real numbers you collected
> between 5 and 12 Dec (teachers created, students through their links, questions). **Do not round up. Do not call test
> usage "users".**

**"Why won't ChatGPT / Gemini voice just do this?"**
> They are general assistants: they don't know the student's teacher, their notes or their syllabus, and the teacher sees
> nothing. We sell to the teacher: their face and name, their notes answered first, their dashboard. Students trust their
> own teacher more than any app. And we're built for code-mixed Indian speech in 7 languages, with grammar that matches
> the teacher's gender.

**"Physics Wallah / Doubtnut / big edtech already have AI doubt-solving."**
> They have their own teachers and their own students. We're for the other lakhs of independent tutors and small coaching
> centres who will never build this themselves. We are a tool for them, not a competitor to them.

**"Isn't this just a talking-photo wrapper on an LLM?"**
> The LLM is about 10% of it. The work is the voice loop: end-of-turn detection that waits through pauses, interruptions,
> language switching mid-call, streaming speech sentence by sentence, the teacher's notes searched first, and a fallback
> for every vendor. Offer to show the call: pause, interrupt, switch language.

**"What does it cost you per student, and how do you make money?"**
> Teachers pay Rs 99 per active student per month; institutes Rs 69. At list prices, a typical student who uses it about one
> day in three costs us about Rs 30-75 a month; a heavy daily voice user Rs 90-230. So gross margin is about 70% with
> caching and the cheaper voice tier, about 20% in the worst case. Spoken audio is the biggest cost; caching common
> answers' audio is the first lever. A daily answer cap stops one student from costing more than they pay.

**"What if it gives a wrong answer, out loud, to a child who trusts it?"**
> That is our biggest risk. What we do today: the working is shown on screen, not only spoken; it says "I'm not sure, check
> your NCERT book" instead of guessing; every answer has a Report button that goes to a review queue; a teacher's notes come
> first. In the Sarvam setup a second model checks hard maths: 97.9% vs 91.7% on a 48-problem sample (small sample, say
> so). Next: the teacher sees the reported answers for their own AI and fixes their notes.

---

## 2. Product

**"Who is the customer: student or teacher?"**
> The teacher pays and brings the students; the student uses it. Students without a tutor use Vigya, our own teacher, free
> with a daily cap.

**"Can the teacher use their own voice?"**
> Not yet: they choose from 8 Indian voices that speak all 7 languages. The teacher's own recordings already become
> notes (we transcribe them), so the AI explains things in the teacher's words. Cloning the voice itself is next; the
> consent step for it (likeness, voice, AI disclosure, recorded with a timestamp) is already in place.

**"How long does a teacher take to set it up?"**
> Under 5 minutes: photo, a voice, subjects, style, three consent ticks, and notes from a PDF, pasted text, or a
> 1-2 minute voice recording we transcribe with Whisper. (Demo it.)

**"How do you know where an answer came from?"**
> The teacher's notes are searched first. If they match, the answer says so on screen ("From Sharma Sir's notes:
> River-boat, p. 3"). If neither the notes nor the syllabus match well, it doesn't guess: it says "I'll check this with
> Sharma Sir", and the question goes to his dashboard.

**"Does it remember the student?"**
> Yes, per teacher: what they asked recently, the topics they keep coming back to, and homework not yet done. That goes
> into the AI's context, so it slows down on weak topics and asks about homework once. It's stored in Postgres against
> an anonymous id, not a name.

**"Why not pgvector / LiveKit / Pipecat?"**
> Retrieval: a teacher's notes are a few pages, and students say exact terms ("river-boat", "angle of repose"). Keyword
> search (BM25 with Hindi aliases) finds them in milliseconds with no embedding call in the voice path, which saves
> about 200-400 ms per turn. Embeddings are the plan for large note sets. Transport: a phone browser with plain HTTPS
> streaming works on any 4G network and through college firewalls, with no WebRTC server to run. We do the same jobs
> those frameworks do: streaming speech in, interruption, and sentence-by-sentence speech out.

**"What's your latency?"**
> The call shows its own reply time after each answer: say the number on the screen. Honest breakdown from Mumbai: about
> 0.65 s to be sure the student finished, 0.3-0.9 s speech-to-text, 0.8-1.4 s to the first sentence, 0.5 s to the first
> audio. A short "hmm" in the teacher's voice plays at once, so the silence is never more than about a second. We have not
> hit 1.5 s on every turn yet; ⟳ measure on the venue Wi-Fi.

**"What does the teacher get out of the dashboard?"**
> How many students, what they asked, which topics, which languages, how often the teacher's own notes answered, and the
> questions no notes covered, each with an "Add a note" button. That last list is what the next class should cover.

**"What languages?"**
> English, Hindi (and Hinglish), Tamil, Telugu, Marathi, Bengali and Kannada, for speech in and out. The reply follows the
> language the student used in that turn, not a setting.

**"Does it work on a cheap Android phone / bad network?"**
> It's a web app: no install, works in the phone browser. Speech streams sentence by sentence, so it starts talking in about
> 1-2 seconds. Without a network it falls back to an in-browser model and the browser's own speech, so it degrades instead
> of failing. We have not yet load-tested on low-end phones; that's on the list.

**"Photos of questions?"**
> Yes: the student photographs the book, and a vision model reads it (Groq `qwen/qwen3.8-27b`, set on Vercel 4 Dec). Check
> this works on the finale deployment before going on stage.

**"How is Wispr Flow part of this?"**
> We built it hands-free with Flow, and Flow is how students who prefer typing dictate long doubts into the chat box in any
> app. The product itself is voice-first, which is the theme: students talk to their teacher instead of typing.

---

## 3. Technology

**"What's the stack?"**
> Next.js web app on Vercel (Mumbai). Gnani for speech in and out (7 languages, code-mixed Hindi). Groq `gpt-oss-120b` for
> answers. BM25 search with Hindi aliases over 231 syllabus notes, 1,816 practice and past-paper questions, and each
> teacher's own notes. Neon Postgres for teachers, pilot codes and dashboard events. 360+ unit tests. `docker compose up`
> runs it with no keys.

**"What breaks first at scale?"**
> Vendor limits, not our servers. At 10,000 students a day we need about 160 live speech sessions at peak; the Gnani account
> today allows one active request. Then the free LLM tier (about 1,000 requests a day against about 94,000 needed). Fixes:
> paid speech contracts with written concurrency, a second speech vendor behind the same interface (Sarvam is already wired),
> a paid LLM with failover, and a shared rate limiter. Full plan in `docs/ARCHITECTURE.md` section 8.

**"What if Gnani or Groq raise prices or shut down?"**
> Every vendor has a fallback already in the code: one setting switches speech to Sarvam; any OpenAI-compatible model can
> replace Groq; the last resort is the browser's own speech and an in-browser model.

**"How do you stop a teacher's 'style' from jailbreaking the AI?"**
> The style is passed as fenced data under the rules, capped at 600 characters, and the prompt says it never overrides the
> safety, honesty, language or format rules. The same goes for notes: they're reference data, not instructions.

**"How do you animate the face?"**
> In the browser, on a canvas: the lips move with the loudness of the voice, plus blinks and small head motion. It costs
> nothing per minute. Vigya also has a hosted video avatar (Simli), capped per student, because video is expensive at scale.

---

## 4. Business and market

**"How big is this?"**
> About 38 lakh students register for JEE Main and NEET-UG each year, and crores sit the board exams. On the teacher side,
> there are lakhs of private tutors and coaching centres. Don't quote a tutor count you can't source; say "lakhs" and move on.

**"Go-to-market?"**
> Teachers, not students. One tutor brings a batch of 20-60 through a WhatsApp link, so there's no cost per student acquired.
> Start with 10 tutors in 3 states (Hindi belt, Tamil Nadu, Maharashtra), then small coaching chains.

**"Why would a teacher pay?"**
> More students without more hours, fewer late-night WhatsApp doubts, and the dashboard shows where the batch is stuck. At
> Rs 99 a student, the cost is under 5% of what home tuition costs (Rs 2,000-10,000 a month), so a teacher can add it to their fee.
> ⟳ Back this with what the teachers you interview say.

**"Won't this replace teachers?"**
> The opposite: the AI carries the teacher's name and notes, and sends the teacher what students got stuck on. Teachers
> stay in charge of their students.

**"What's your moat?"**
> Distribution through teachers (each brings a batch), the teacher's notes and dashboard data (switching costs), and a voice
> stack tuned for code-mixed Indian speech. Be modest: "the moat is the teacher network we build in the next 6 months".

**"What would you do with money / what do you need?"**
> 10 tutors and coaching centres to pilot with, a speech partner for volume pricing and concurrency, then seed funding for
> phone sign-in, parental consent and the voice-cloning feature.

---

## 5. Safety, privacy and legal

**"Children's data? India's data protection law (DPDP)?"**
> Students on the teacher dashboard are anonymous: a hash of a random device id, different per teacher. The dashboard
> keeps the question (cut to 240 characters), never answers, names or phone numbers. History and progress stay on the
> device. Before a paid launch: phone sign-in with verifiable parental consent (the DPDP Rules require it for under-18s).
> Today's consent is a checkbox, and we say so.

**"Someone uploads another person's photo, or a celebrity."**
> The creator must confirm the photo is theirs or used with written consent. New teachers are reachable only by their own
> link until we approve them for the public list in `/admin`. (For the finale, `TEACHERS_AUTO_LIST=1` lists them at once;
> turn it off afterwards.) Next: report-a-teacher and photo checks.

**"Is it clear to students that it's an AI?"**
> Yes: "AI replica of Sharma Sir" is on screen for the whole call, in the chat and on the share page, plus a note that
> it can make mistakes. The teacher agrees to three things before creating it (their likeness, the voice, and that
> students always see it is an AI), and we store when and to which wording.

**"Does it work on a 4G phone?"**
> Yes. There's a voice-only mode: no video, a still photo, and speech as small MP3s streamed sentence by sentence. It
> turns on by itself when the phone reports Data Saver or a slow connection.

---

## 6. Things not to say

- Don't say "users" or "pilot students" for test usage. Don't say "students love it" without a quote.
- Don't say "voice cloning" or "his own voice": the teacher picks one of 8 voices. Don't say "34 voices".
- Don't say "pgvector" or "LiveKit": we don't use them (see the answer above for why).
- Don't promise accuracy numbers beyond the 48-problem router sample, and say it's small.
- Don't say "works offline" without "with a smaller in-browser model, on phones that support WebGPU".
- Don't name a tutor-market figure you can't source.

## 7. Before you go on stage (12-13 Dec)

- [ ] Production runs this branch (merge to `main`), and `/api/config` shows `vision: true`.
- [ ] Judges can get in: `PILOT_MODE=0` for the day, or a demo code handed out on a card.
- [ ] Paid Groq tier or a second key, so 200 people in the room can't exhaust the free tier.
- [ ] Two demo teachers ready (one male, one female voice), each with a page of notes, plus a third created live.
- [ ] Phone hotspot; recorded backup video; `/live?demo=1` as the last resort.
- [ ] The yellow boxes in the deck are filled with real numbers, or removed.
