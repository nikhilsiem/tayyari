# Brightor (repo: tayyari): context for working on this project

Read this first. It says what the product is, how the code is laid out, the rules the owner has set, and where
things stand. Keep it current: when a feature ships or a rule changes, update the section here and the doc it
points to, in the same commit.

## What it is

Brightor is an AI tutor for Indian students (JEE, NEET, Class 9-12 boards) that talks by voice, text and photo,
in English, Hindi and other Indian languages. Three kinds of teacher:

- **Vigya**: the built-in tutor (`builtin`).
- **House tutors**: original AI tutors made by Brightor, with AI-generated photos of people who do not exist (`house`).
- **Created teachers ("twins")**: a real teacher's AI, made from their photo, notes, interview and corrections, shared
  with their students by link or batch code. Labelled "AI replica of X" everywhere.

The repo and some storage keys still say `tayyari` / `vigya` (old names). The brand is Brightor.

## Stack

Next.js 15 (App Router) on Vercel (region `bom1`), Neon Postgres over the serverless driver, vitest, Playwright.
LLM and speech in free mode: Groq (chat, transcription) and Gnani (speech); Sarvam optional. Sentry for errors
(org `fixproof-gr`, project `tayyari`; `tunnelRoute: false` in `next.config.ts`, because the managed tunnel route
broke the Vercel type check). Details: `docs/ARCHITECTURE.md`, environment variables in its section 12.

Every store has an in-memory fallback (kept on `globalThis`) when `DATABASE_URL` is empty, so tests and local runs
need no database. Tables are created on first use (`create table if not exists`, then `alter table ... add column
if not exists` for later columns): there is no migration tool.

## Map

| Where | What |
|---|---|
| `app/api/chat/route.ts` | One answer: teacher resolve, batch check, retrieval (twin cards, teacher notes, syllabus), prompt, stream, then dashboard event and inbox thread via `after()` |
| `lib/prompts.ts` | System prompt: teaching rules, grounding (cite / syllabus / "I'll check with your teacher"), `twinBlock` (style and rules), memory |
| `lib/server/llm.ts`, `router.ts`, `provider.ts` | Providers, routing, failover, budgets |
| `lib/server/retrieval.ts`, `kb-index.ts`, `content/` | BM25 over the syllabus notes (`npm run kb:build`) |
| `lib/server/teachers.ts`, `teacher-auth.ts` | Teacher store, edit key / phone-account ownership (`ownerOnly`), batch join codes |
| `lib/server/teacher-stats.ts`, `teacher-flags.ts`, `student-memory.ts` | Dashboard events, reported answers, per-student memory (covered, struggles, homework, teacher's notes for one student) |
| `lib/twin.ts` | Twin vocabulary shared by browser and server: card kinds and sources, interview questions, `reviewList`, `examSession` |
| `lib/gaps.ts`, `components/TwinGaps.tsx` | Teach what your AI missed: questions answered without the tutor's notes, ranked; the tutor's answer becomes cards |
| `lib/server/teacher-knowledge.ts` | Knowledge cards: store, BM25 search with source weight x `trust()`, topic expansion, `twinContext` |
| `lib/server/twin-extract.ts`, `twin-review.ts`, `twin-interview.ts` | Words into cards (LLM); background fact and contradiction check; interview answers |
| `lib/server/teacher-inbox.ts` | Threads: "ask" (handed to the teacher) and "answer" (to review); replies reach the student |
| `app/api/teachers/[id]/*` | Teacher APIs: knowledge, interview, inbox, ask, replies, join, access, stats, flags, homework |
| `components/TeacherManage.tsx` | The teacher's page: answer settings, access, inbox, check list, knowledge, dashboard, homework, parent note, embed |
| `lib/hold.ts`, `components/TwinSettings.tsx` | Tutor approval (hold-before-send) and hints-first settings |
| `lib/server/cost-meter.ts`, `pilot-signals.ts`, `lib/parent-report.ts` | Cost per active student, weekly go/kill signals (CSV in `/admin`), weekly parent note |
| `components/VoiceCall.tsx`, `lib/client/voice-session.ts` | Live voice call (keyboard keys in `lib/ui/call-keys.ts`) |
| `lib/stt-language.ts`, `lib/server/stt-free.ts` | Speech in the language spoken: picker is a hint; Urdu script becomes Hindi (via Gnani); unsupported languages become English |
| `components/Avatar.tsx`, `SimliAvatar.tsx` | Canvas photo animation (free); hosted Simli avatar (paid, capped per student) |
| `public/embed.js` | One-line widget for a teacher's own website |
| `scripts/journeys/` | Teacher and student journey scripts with timing |
| `lib/thread-flow.ts`, `lib/usage.ts` | Pure rules of an inbox thread (settle, studentView) and the usage and cost arithmetic |
| `verify/` | Property checks of those two (`node --no-warnings verify/*.check.mjs`), the ledger and the planted-defect reports |
| `scripts/demo/` | `npm run demo`: the app in memory with a stand-in model and a seeded demo tutor (docs/LAUNCH.md) |
| `scripts/readiness.mjs`, `scripts/peak.mjs` | `npm run readiness -- --url` (read-only check of a deployment); `npm run peak` (local load test) |

## Docs

| Doc | What |
|---|---|
| `docs/ARCHITECTURE.md` | System, data, latency, scale, env vars |
| `docs/TWIN_PLAN.md` | Teacher twins: phases, status, knowledge checks, where the code is, what is next |
| `docs/MULTI-TEACHER-PLAN.md` | The earlier multi-teacher plan |
| `docs/TECH-DEBT.md` | Known debt |
| `docs/LAUNCH.md` | The demo runbook, what to integrate (free and paid, with prices) and the UI research |
| `docs/PILOT.md` | Running the pilot; the tutor pilot, its go/kill lines (draft) and open questions |
| `docs/AVATAR.md`, `VOICE-VENDOR-COMPARISON.md`, `*-RESEARCH.md` | Research and vendor notes |
| `docs/pitch/`, `docs/brand/`, `docs/research/` | Pitch, brand, background research |

## Rules from the owner

- **Branches**: work on the session's `claude/...` branch. Merge to `main` (production deploys from `main`) only
  when the owner says so for that batch. No pull requests unless asked.
- **No paid services yet.** Build on free tiers; list paid options as "later" with their cost.
- **Consent and likeness**: never use a real person's photo, voice or name without their consent. A twin is only of
  the person creating it, or made with their written permission (the create form requires the declaration).
  House tutors' photos are AI-generated people who do not exist, and say so.
- **No fabricated traction** in the pitch or product: no invented users, quotes or numbers.
- **Competitors**: learn from public pages only. Do not reverse engineer or copy another product's app, text or look
  (for example TwinCafe, whose terms forbid it). Build the same capabilities with our own design and words.
- **Production data**: do not create test teachers or students in the production or preview database. Test locally
  with `DATABASE_URL` empty (in-memory).
- **Secrets**: never ask the owner to paste a secret into chat, and do not list secret values. The owner sets secrets
  in Vercel themselves.
- **Privacy**: students are anonymous to teachers (a per-teacher hash). Anything stored about a student is deleted
  with their account (`lib/server/accounts.ts`) and with the teacher (`deleteTeacher` in `teachers.ts`); add new
  tables to both.
- Commit messages and code carry no AI model names.

## How to check work

- `npm run typecheck` and `npm test` (vitest; all tests must pass). `npm run check` also builds.
- When `lib/thread-flow.ts` or `lib/usage.ts` changes, run both checks in `verify/` and keep `verify/ledger.tsv` true
  (docs/PILOT.md, "Checks before and during the pilot").
- Local run: `DATABASE_URL= npx next dev -p 3100`, then drive it with Playwright (`require('playwright')` works; no
  install needed). Without AI keys the app runs, but LLM steps use their fallbacks (notes become cards word for word;
  the background card check does nothing), so check those on the Vercel preview of the branch.
- There is no ESLint config, so `next lint` does not run.

## Status (December 2026)

Live on `main`: voice, text and photo tutoring; multi-teacher with house tutors; teacher dashboards; per-student
memory; phone OTP login and parental consent; synced history; spoken-audio cache; Sentry; keyboard control for live
calls; teacher twins phases 1-9 and the six knowledge checks (`docs/TWIN_PLAN.md`).

On branch `claude/tutor-pilot-sprint` (not merged): the tutor pilot (docs/PILOT.md): trial and batch plan, tutor
approval and hints first, photo optional, Vigya hidden from batch students, cost meter and signals CSV in `/admin`,
tutor's weekly numbers, parent note, rewritten `/for-teachers`. Then, on the same branch: a held answer can no longer be dismissed (the
student would wait for ever), readiness and peak scripts, vendor quote request (`docs/VENDOR-QUOTES.md`), remove a
tutor's photo, parent note in Hindi, a "students waiting" banner and send confirmation on the tutor page, and the
property checks in `verify/`. After two review rounds: a tutor acts once per thread, photos and short doubts are
held (the inbox keeps the photo and the last two chat turns), chat limits per student, and the parent note needs 3
students. Then: "Teach what your AI missed" on the tutor page (`lib/gaps.ts`), a video-call screen with ringing and
the student's own camera tile, a face for the demo tutor (AI-generated), an illustrated explainer video
(`brag-output/explainer.mp4`) and a launch page (`brag-output/hub/`). Until 15 January: no voice cloning, video avatar,
live takeover or new languages.

On branch `claude/happy-feynman-zal8y1` (not merged): speech is transcribed in the language spoken, Hindi never in Urdu
script, English for languages the app does not speak, marked "Translated to English" (docs/ARCHITECTURE.md, "Speech
language"). The call screen also got a landscape layout (face beside the controls), a "Send now" button after 4 s of
speech, and fits 320 px phones.

Next, not started: the teacher's cloned voice and a video avatar from their own video (paid); live takeover by the
teacher (free, large); learning from links; developer API and webhooks; paid calls (the owner is not ready for
payments); one flawless demo teacher with real JEE physics notes.
