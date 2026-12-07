# Brightor for teachers: plan to the finale (13 Dec 2026)

**The pitch in one line:** any teacher can create an AI version of themselves (their face, a voice, their notes, their way of
teaching), and their students can study with that teacher by voice, in their own language, at any hour.

Vigya stays the house teacher. Teachers bring their own students, and Brightor is how they reach more of them.

## Who pays

| Customer | What they get | Price to test at the finale |
|---|---|---|
| Independent tutor (lakhs in India, 1 batch at a time) | Their own AI teacher, a share link for their WhatsApp group, a dashboard of what students asked | Free up to 10 students, then Rs 99 per active student per month |
| Coaching institute | An AI teacher for each faculty member, institute branding, reports per batch | Rs 69 per student per month (500+ students, yearly) |
| Student | Vigya free each day, plus any teacher their tutor shares | Free up to a daily limit |

**Why per student:** our cost scales with use. At list prices (docs/ARCHITECTURE.md section 7) a student who calls every day
costs Rs 90-230 a month; a typical student who uses it one day in three costs about Rs 30-75. A flat "unlimited students"
plan would lose money. Gross margin at Rs 99: about 70% for a typical student with the cheaper voice tier and caching,
about 20% at worst-case list prices. The daily answer cap stops the heaviest users from costing more than they pay.

The numbers are assumptions to test with real teachers before 13 Dec (see Phase 4).

## Phases

### Phase 1: one teacher becomes many (engine) — done 4 Dec
- [x] A teacher model (`lib/teachers.ts`): name, gender, subjects, tagline, teaching style, voice, portrait, mouth and eye boxes.
  Vigya is the built-in teacher.
- [x] A voice catalogue: male and female Gnani `timbre-v3.0` voices (all of them speak all 10 languages), with Sarvam and
  browser equivalents.
- [x] A teacher store (`lib/server/teachers.ts`): Neon table `teachers`, with an in-memory store when there is no database
  (docker / dev). Each teacher gets a secret edit key.
- [x] API: `GET/POST /api/teachers`, `GET/PATCH/DELETE /api/teachers/[id]`, `GET /api/teachers/[id]/portrait`.
- [x] Prompts take the teacher: name, gender (male teachers speak about themselves in the masculine form in all 7 languages),
  subjects and the teacher's style.
- [x] Chat and speech use the selected teacher (a `tayyari_teacher` cookie, so every request carries it, including `<audio>`
  requests). The teacher's own notes are searched and given to the model before the shared notes.

### Phase 2: the screens — done 4 Dec (and `/for-teachers` from Phase 3)
- [x] `/teachers`: students choose a teacher.
- [x] `/t/[id]`: a teacher's share link, which opens the app with that teacher selected.
- [x] `/teach/new`: a teacher creates their AI teacher in about 2 minutes (photo, lips and eyes alignment, voice with preview,
  subjects, style, notes).
- [x] `/teach/[id]`: manage the teacher (edit, share link, delete).
- [x] Home, Live call and Chat show the chosen teacher's face, name and voice. The UI strings swap Vigya's name for the
  teacher's, with he/him (and the common Hindi masculine endings) for male teachers. The call greets in the teacher's name.
- [x] Only Vigya uses the hosted video avatar and the pre-recorded "hmm" clips (they are her face and voice); created
  teachers use the canvas avatar with their own photo, and blink.
- Checked end to end in a browser (create, share link, student selects, chat request answered as the new teacher with their
  own note). Not yet checked with real Gnani voices: needs the keys.

### Phase 3: make it sellable — done 4 Dec
- [x] Teacher dashboard on `/teach/[id]`: students, questions per day, top topics, languages, how often the teacher's own
  notes answered, and questions no notes covered (with "Add a note", which opens the editor with a heading for it). Live
  refresh every 20 s, for the demo. Stored in a new `teacher_events` table (anonymous student hash per teacher, question
  cut to 240 characters, no answers, no names). A voice turn sent twice (speculative + confirmed) counts once.
- [x] Listing approval in `/admin` ("AI teachers" section, `GET/POST /api/admin/teachers`): new teachers are reachable by
  link at once, and appear in the public list only after approval (`TEACHERS_AUTO_LIST=1` lists them at once, for the demo).
- [x] PDF notes upload (pdf.js, loaded only in the creator; text PDFs only, scanned pages are skipped and the teacher is
  told). Notes limit raised to 150,000 characters (about 75 pages).
- [x] A `/for-teachers` page: the offer, prices and "Create your AI teacher".

### Phase 4: finale readiness — 9-12 Dec (not code)
- [ ] Ask on Discord / the finalist email for the finale format: demo length, criteria, and whether there is an on-site build.
- [ ] Judges' access: set `PILOT_MODE=0` on the finale deployment, or put a "Demo" code on `/join`.
- [ ] Photo doubts: set `REASONING_VISION=true` with a vision model (`/api/config` reports `vision: false` today).
- [ ] Paid Groq tier for the demo day; warm up before going on stage; phone hotspot; recorded backup video; `/live?demo=1`.
- [ ] 2-3 demo teachers created with real (consenting) teachers or AI-generated faces, one male and one female.
- [ ] Talk to 5 real teachers. Get 2 to say on record that they would use it. Bring the quotes and pilot numbers.
- [ ] Rewrite the deck: problem, live call, a judge's photo becoming a teacher on stage, pilot numbers, who pays, ask.
- [ ] Rehearse 15 times.

## The 3-minute finale demo (draft)

1. **0:00** "38 lakh students sit JEE and NEET. Their best teacher can only teach one batch at a time."
2. **0:20** Live call with Vigya in Hinglish: pause mid-sentence, interrupt her, switch to Tamil.
3. **1:10** "Now any teacher can do this." Open `/teach/new`, upload a photo, pick a voice, paste a page of notes. Done in
   under a minute.
4. **1:50** Open the share link on a phone, call the new teacher, and ask a question their notes answer. The new teacher
   answers from those notes, in their own name and voice.
5. **2:20** Teacher dashboard and who pays. Pilot numbers. Ask.

## Honest limits (say them before a judge asks)
- The voice is chosen from 8 Indian voices (Gnani has 34; adding more is a one-line change in `lib/teachers.ts`). Cloning a teacher's own voice is on the roadmap. No current vendor in our
  stack clones voices in Indian languages for this price.
- The face is the teacher's photo, animated in the browser (lips, blinks). The photo must be the teacher's own, or used
  with consent. The creation page asks for that.
- A teacher's notes and style are data for the AI, not instructions: the safety and honesty rules always win.
