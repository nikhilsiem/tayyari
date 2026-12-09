# Pilot runbook (about 30 students)

## What is switched on
- **Access codes.** With `PILOT_MODE=1`, the paid routes (chat, speech, avatar, feedback) need a signed cookie. A student gets it by typing their code on `/join` once (valid 120 days). Codes live in the Neon table `pilot_students`.
- **Daily limit.** 30 answers per student per day by default (`daily_answer_cap`, India time). The DEMO code has 200.
- **Avatar minutes.** `monthly_avatar_min` (default 10) per student per month, enforced in the database. If the database fails, the hosted avatar is denied and the free avatar takes over.
- **Report this answer.** The flag under each answer stores the question, the answer and the reason for the team.
- **Dashboard.** `/admin` (enter `ADMIN_TOKEN`): usage per student for today and this month, and the latest reports.

## Settings in Vercel (Project, Settings, Environment Variables)
| Name | Purpose |
|---|---|
| `PILOT_MODE=1` | turns the access codes on (leave unset to keep the site open) |
| `PILOT_SECRET`, `ADMIN_TOKEN`, `DATABASE_URL` | already set (encrypted) |
| `AI_PROVIDER=free` | Gnani speech + Groq chat (`sarvam` to switch back) |
| `GNANI_API_KEY`, `REASONING_API_*` | speech and chat keys |
| `STT_PROVIDER` | `gnani` (default, more accurate) / `groq` (faster) / `auto` |
| `NEXT_PUBLIC_VOICE_ACK=0` | turns off the instant "hmm, okay" clip (default on) |
| `SIMLI_API_KEY`, `SIMLI_FACE_ID`, `NEXT_PUBLIC_AVATAR=simli` | hosted avatar (see AVATAR.md) |

## Day to day (all in Neon's SQL editor, project `tayyari-pilot`)
- Rename a student: `update pilot_students set name = 'Asha' where code = 'VG-XXXXXX';`
- Pause a student: `update pilot_students set active = false where code = 'VG-XXXXXX';`
- Change one student's limits: `update pilot_students set daily_answer_cap = 60, monthly_avatar_min = 20 where code = '...';`
- New code: `insert into pilot_students (code, name) values ('VG-NEW123', 'Name');`

## Before real students use it
1. Collect a parent or guardian consent note for each student (the app's checkbox is not verifiable consent; DPDP Rules apply to under-18s).
2. Set `PILOT_MODE=1`, redeploy, and open `/join` with `DEMO-VIGYA` to check the whole flow.
3. Watch `/admin` and the Gnani and Groq dashboards daily for the first week.

# Tutor pilot (from December 2026)

The second pilot sells to tutors, not students: one beachhead (JEE/NEET/board tutors with a batch of up to 40),
a 30-day free trial for one batch, then a flat monthly price. Vigya is not part of it: a batch tutor's students see
only their tutor (no "Change teacher", no "Open Brightor"). Voice cloning, video avatars, live takeover and new
languages wait until 15 January.

## What the product does for it
- **Trial and plan.** A new teacher gets `plan: trial`, ending 30 days after creation (`teachers.plan` jsonb). The
  owner sets `batch`, the price (Rs 999 or 1,499) and the paid-until date in `/admin`, next to each teacher, after
  collecting UPI by hand. Nothing is charged or blocked automatically.
- **Price arm.** Send each tutor `/for-teachers?p=999` or `?p=1499`; the page shows only that price.
- **Tutor approval.** The tutor's page, "How your AI answers" (`teachers.settings` jsonb):
  - *Check every answer*: every doubt is held; the student sees "Waiting for X to check" and gets the answer on their
    home screen once approved or corrected.
  - *Check only the unsure ones* (default for new teachers): held unless the answer comes from the tutor's own notes.
  - *Send every answer*: as before (existing teachers keep this).
  Greetings and thanks ("hi", "ok thank you ma'am", "धन्यवाद") are never held; any other message is, however short
  ("F=ma?" is a doubt). Held answers are in the inbox, oldest first, with the last two turns of the chat
  ("Earlier in the chat") so a follow-up makes sense. A question sent as a photo is held too, and the inbox keeps the
  photo (JPEG or PNG, up to about 1.2 MB) so the tutor checks against it, and drops it once the tutor has acted. Two
  photo questions are never merged into one thread. A photo the inbox cannot keep (too large, another format) is not
  held: it is answered at once and listed for review. A correction can be one character ("B", "5").
  The tutor acts once on each thread (a second tap or tab gets "Already handled"); the one exception is correcting a
  sent answer they had marked right. A held answer cannot be skipped, and the old-row cleanup never deletes one.
- **Hints first** (default on): a hint and a question back, the full solution only when the student asks ("Show me
  the full answer").
- **Photo optional.** Without a photo the tutor is shown as an initials tile everywhere, and the call uses the still
  tile.
- **Parent note.** The tutor's page, "Weekly note for parents": the batch's week (topics, what needs practice, the
  tutor's checks, homework), copy or send on WhatsApp. About the batch only: students are anonymous to the tutor.
  With fewer than 3 students that week, the note leaves out topics, counts and the tutor's checks, and says why: they
  would point at one child.
- **Tutor's numbers.** The dashboard shows this week's "right, of N you checked", answers waiting, and reply time,
  with four weeks of history.
- **Cost.** `/admin`, "Tutor pilot: cost and signals": this month's cost per active student at paid-vendor list
  rates (`COST_RATES`), red above Rs 20. "Download the weekly signals (CSV)" gives one row per tutor per week.

## Go/kill lines (DRAFT: for the CPO and CTO to confirm the numbers)
Measured weekly from the CSV (`/api/admin/pilot?format=csv`). Each line needs a number for go, for kill, and a rule
for the space between them; the decision document leaves gaps (see "Open questions").

| Signal | CSV column | How it is measured | Go | Kill |
|---|---|---|---|---|
| Tutors who start | `first_question` | the first student question after creation | _confirm_ | _confirm_ |
| Pre-payment | `plan`, `paid_until` | recorded by hand in `/admin` after UPI | _confirm_ | _confirm_ |
| Active students per batch | `active_students` | students with at least one answer that week | _confirm_ | _confirm_ |
| Questions per active student | `questions_per_student` | per week | _confirm_ | _confirm_ |
| Accuracy | `accuracy`, `reviewed` | approved / (approved + corrected), answers the tutor checked that week | _confirm_ | _confirm_ |
| Tutor's reply time | `turnaround_hours` | median hours from a held answer or ask to the tutor's action | _confirm_ | _confirm_ |
| Cost per active student | `cost_per_active_student_rs` | measured usage x `COST_RATES` | Rs 20 or less | _confirm_ |

Proposed rule for results between go and kill: run two more weeks with the same tutors, then decide on that number.

## Open questions
- **Accuracy is biased.** It counts only answers the tutor checked. With "check only the unsure ones" those are the
  hard ones, so it reads low; a tutor who approves without reading makes it read high. Read it with `reviewed`.
- **Five tutors cannot compare two prices.** Two or three per arm will not separate Rs 999 from Rs 1,499; treat the
  arms as a first read on willingness to pay, not a test.
- **Rs 999 for 40 students is about Rs 25 a student.** A Rs 20 cost target leaves little margin at a full batch.
- **The cost is a projection.** Production speech and chat run on free tiers, so the cash cost today is near zero.
  The meter prices the measured usage at paid list rates. Speech-to-text seconds are estimated from the transcript.
- **Batch size is not enforced.** Nothing stops a 41st student; check `active_students` in the CSV.

## Settings for the tutor pilot
| Name | Purpose |
|---|---|
| `COST_RATES` | optional JSON of rupees per unit to price the meter, e.g. `{"tts_chars":0.003}` (defaults: Sarvam's card) |
| `VOICE_CAP_CHARS` | optional monthly paid-speech budget per student, in characters (off by default; turn on with paid speech, e.g. `4000`). Past it, the browser voice speaks, for free |

## Checks before and during the pilot
- **Readiness of a deployment.** `npm run readiness -- --url https://<preview or production> [--teacher <id>]`, with
  `ADMIN_TOKEN` in the environment for the owner checks. GET requests only: it creates nothing and calls no AI vendor.
  One PASS or FAIL line per check with its time (health, speech configured, pages, the trial and price arm, embed
  script, the admin numbers and CSV, and that admin refuses without a token). Exit 1 on any failure, 2 without `--url`.
  Health fails unless the database answers, and a check fails unless rate limits are shared across servers: a local
  run (localhost or 127.x) prints those two as INFO, not FAIL, since it has no database by design. `--no-speech`
  skips the speech check.
- **Peak test.** `npm run peak -- --url http://localhost:3100 --users 40 --seconds 60`. Local addresses only: it
  refuses previews and production. Run the app with `DATABASE_URL` empty and, to measure the app and not a vendor's
  free-tier limit, point `REASONING_API_BASE` at a stand-in model. Prints first-byte and full-answer p50, p95 and p99,
  answers a second and errors. `--same-ip` sends every student from one address, as a classroom on one Wi-Fi does:
  the chat limits are per student (20 a minute) and wide per address (240 a minute), so a batch behind one router is
  not refused. On a laptop-class machine: 30 students for 20 s gave 439 answers, first byte p95 1.4 s,
  no errors. These are this machine's numbers; the vendors' limits at peak are in `docs/VENDOR-QUOTES.md`.
- **Vendor quotes.** `docs/VENDOR-QUOTES.md`: the usage behind the cost (what is measured, what is assumed), the cost
  per active student worked by hand (Rs 21.05 at list rates, Rs 16.85 with `VOICE_CAP_CHARS=4000`), the volumes to
  price at 200, 2,000 and 10,000 students, six questions for each vendor, and a table for the answers.
- **Property checks.** The rules of a held answer (`lib/thread-flow.ts`) and the cost arithmetic (`lib/usage.ts`) are
  checked by a small model that runs the real functions: `node --no-warnings verify/thread-flow.check.mjs` (every
  reachable state) and `node --no-warnings verify/cost.check.mjs` (bounded). What each promises, its level and its
  last result are in `verify/ledger.tsv`; the reports of planted defects are in `verify/mutation/`. A held answer
  reaches the student exactly when the tutor approved, corrected or replied; it can never be dismissed; what the
  student sees is never empty.
