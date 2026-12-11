# Brightor / Vigya: technical architecture

Written 17 Nov 2026 from the code at `main` plus the streaming-STT branch. Two halves: **how it works today** (sections 1-6) and
**how we get it to 10,000+ users a day** (sections 7-12). Every number is tagged: **measured** (we ran it), **documented**
(a vendor page or repo doc says so), or **assumption** (my estimate, change it when the pilot gives real data).

---

## 0. The short version

Vigya is a voice and text tutor for Indian JEE, NEET and Class 9-12 students, in 7 languages. It is a Next.js web app (PWA) on
Vercel, with a few vendor APIs behind it: speech-to-text and text-to-speech (Gnani in "free" mode, Sarvam as the alternative),
an LLM (Groq `gpt-oss-120b` in free mode), a small searchable knowledge base shipped inside the app, and a Postgres database
(Neon) used only for the pilot's access codes and usage counters.

**Today it is built for about 30 pilot students.** Nothing in the design is wrong for scale, but five things would fail
first at 10,000+ users a day:

| # | What breaks first | Why | Fix (section 8) |
|---|---|---|---|
| 1 | **The chat LLM** | Groq's free tier is about 1,000 requests a day for the whole account (README, unverified); the base scenario needs about 94,000 | Paid multi-provider LLM gateway with failover, plus an answer cache |
| 2 | **Speech vendor concurrency** | Gnani allows one active request per account (documented in our code comments, measured as 429s); the streaming session cap is not published | Written enterprise limits from Gnani, a second vendor behind the same interface, TTS audio cache |
| 3 | **Rate limiting and quotas** | Rate limits live in each serverless instance's memory (`lib/server/http.ts`), so they barely limit anything | Shared store (Redis) keyed by user, plus a global vendor budget guard |
| 4 | **Identity and data** | Pilot access codes, history and progress in `localStorage` only | Phone-OTP accounts, server-side history, verifiable parental consent |
| 5 | **Visibility** | No error tracking, no latency metrics, no alerts, no CI | Observability and CI before any growth |

Cost at that scale is dominated by **text-to-speech**, then speech-to-text, then the LLM (section 7). With Sarvam's published
prices as the only public reference, the base scenario is roughly **Rs 9-23 lakh a month**, or Rs 90-230 per daily user. That
is a unit-economics problem as much as an engineering one, which is why caching and shorter spoken replies matter.

---

## 1. System map (today)

```mermaid
flowchart LR
  subgraph Browser["Student's phone / laptop (PWA)"]
    UI["Screens: Home, Live call, Chat, Chats, Practice"]
    VS["Voice session engine\n(mic, VAD, turn-taking, playback)"]
    LS[("localStorage\nhistory, progress, prefs")]
    WL["WebLLM + browser speech\n(offline fallback)"]
  end
  subgraph Vercel["Vercel (bom1, Mumbai): Next.js"]
    API["API routes\n/api/chat /api/stt /api/tts/stream\n/api/voice-token /api/config ..."]
    KB[("Knowledge base in the bundle\nBM25 index: 231 notes + 1,816 questions")]
    MW["Middleware: pilot cookie check"]
  end
  subgraph Relay["Voice relay (Fly.io, Mumbai), optional"]
    R["WebSocket relay\nHMAC token, re-chunk, translate"]
  end
  subgraph Vendors
    G["Gnani: STT prisma-v3.0, TTS timbre-v3.0"]
    L["Groq: gpt-oss-120b (chat)"]
    S["Sarvam (alternative mode)"]
    SM["Simli (hosted avatar, capped)"]
  end
  DB[("Neon Postgres\npilot_students, usage_events, feedback")]

  UI --> VS
  UI --- LS
  VS -- "REST audio, chat stream, TTS stream" --> MW --> API
  VS -- "WebSocket PCM (streaming STT)" --> R --> G
  API --> KB
  API --> G
  API --> L
  API -. "AI_PROVIDER=sarvam" .-> S
  API --> DB
  VS --> SM
  VS -. "no server keys" .-> WL
```

Design rules that explain most choices:

- **Keys never reach the browser.** Everything vendor-facing goes through our routes or the relay.
- **Fail soft.** Every server feature has a fallback: streaming STT falls back to REST, the hosted avatar to the free canvas
  avatar, the server LLM to the in-browser model, vendor speech to the browser's own speech. A vendor outage degrades the
  call; it does not end it.
- **Stateless servers.** Nothing important lives in a function's memory except caches and rate limiters, which is what makes
  horizontal scaling easy and also what makes the rate limiting weak (section 4).

---

## 2. The pieces, one by one

### 2.1 The web app (client)

| Part | Where | What it does |
|---|---|---|
| Screens | `components/*.tsx`, `app/*/page.tsx` | Home (greeting, quick starts, streak), Live (voice call), Chat (text, photos), Chats (history), Practice (questions), Profile/Settings |
| Preferences and history | `lib/ui/prefs.ts`, `history.ts`, `progress.ts` | All in `localStorage`: language, exam, profile, chat history, practice streak. **No accounts, no sync.** |
| Languages | `lib/types.ts`, `lib/ui/i18n.ts` | 7 languages. `lib/language-detect.ts` picks the language of each turn from the script of what was said or typed; the settings language is only the default |
| Offline fallback | `lib/client/webllm.ts` | A small in-browser model (needs WebGPU) answers when the server LLM is unreachable |
| PWA | service worker | Installable; static assets cached |

### 2.2 The voice call engine (`lib/client/voice-session.ts`, about 1,700 lines)

A hands-free loop in the browser. One turn, in order:

1. **Capture**: 20 ms audio frames from the mic; the browser's noise suppression and echo cancellation are on.
2. **Voice activity detection** (`lib/client/vad.ts`): an energy detector in the speech band with a noise-floor estimate.
   It declares the end of an utterance after **650 ms** of silence. It is deliberately simple: no model download.
3. **Speech to text**, one of two paths:
   - **REST** (default): the finished utterance is sent as a WAV to `/api/stt`, which calls Gnani (or Groq Whisper).
   - **Streaming** (new, behind a flag): audio frames flow over a WebSocket to the voice relay while the student speaks;
     transcripts come back per segment. See section 3.
4. **Turn-taking** (`lib/client/endpointing.ts`): *has the student finished?* A transcript that ends with `?`, `.` or a danda is
   answered at once. One that ends with "and", "the", a comma or a filler ("um") makes Vigya keep listening for up to 1.4 s
   more, and a continuation is merged into the same turn. The "hmm" acknowledgement clip is armed only after the turn is
   committed. (Fixed on 17 Nov; before that a 650 ms pause counted as the end of the turn.)
5. **LLM**: `/api/chat` streams the reply. The client cuts it into sentences as they arrive.
6. **Text to speech**: each sentence is fetched from `/api/tts/stream` (Gnani SSE: first audio in about 0.5 s) and queued, so
   Vigya starts talking before the LLM has finished.
7. **Playback and barge-in**: if the student speaks over her, playback stops and the loop restarts from step 1. A stricter VAD
   threshold while she speaks avoids hearing her own voice.
8. **Avatar**: a free canvas avatar (lips driven by audio level) or a hosted Simli avatar with a per-student monthly minute cap.
9. **On screen**: live captions, the sentence being said and what the app heard, plus a transcript panel on desktop.

### 2.3 The API layer (Vercel serverless, region `bom1`)

| Route | Job | Vendor call | Limit today |
|---|---|---|---|
| `POST /api/chat` | Stream the tutor answer; retrieves notes first; detects the turn's language | Groq (free mode) or Sarvam | 20 req/min per IP (in memory), 120 s max, daily answer cap per student |
| `POST /api/stt` | One utterance to text, in the language spoken (`lib/server/stt-free.ts`) | Gnani, or Groq Whisper first if `STT_PROVIDER` says so | 40 req/min per IP, 60 s max |
| `GET /api/tts/stream` | One sentence to MP3 | Gnani SSE, REST fallback | 120 req/min per IP |
| `POST /api/voice-token` | Mint a 60 s HMAC token for the relay | none | 30 req/min per IP |
| `GET /api/config` | Which server features exist (so the client picks fallbacks) | none | none |
| `/api/pilot/*`, `/api/admin/*`, `/api/feedback` | Access codes, admin dashboard, "report this answer" | Neon | per IP |
| `/api/simli/*`, `/api/avatar-frame` | Hosted avatar session and usage | Simli | per IP, monthly minutes per student |

**Speech language** (`lib/stt-language.ts`, `lib/server/stt-free.ts`). The picker is a hint, never forced: forcing it made
Tamil or English speech come back as Hindi-letter nonsense. Whisper reports the language it heard. Hindi written in Urdu
(Arabic) script, which Whisper does for real Hindi voices and keeps even with Hindi forced, goes to Gnani with a Hindi
hint. A language the app does not speak gets a second opinion from the other recogniser, then English. Last, the text
must be in its language's script (`scriptFits`): Gurmukhi or Gujarati script marked English, or Urdu script marked Hindi,
is asked for in English (Whisper's translation to English, then Gnani; one Whisper call, as the free tier allows 20 a minute), and failing that the answer is empty text. Speech in a language the app does not speak must also read as English (`looksEnglish`: English function words), not romanised Gujarati or Punjabi
so the student is asked to repeat. Hindi with another picker, which Gnani writes with English words in Latin, is taken
from Whisper. Normal speech costs one call; the live call waits 25 s for a transcript. Known limits: the English
fallback is a translation, so its wording can be rough; Gujarati with fewer than two Gujarati-only words can stay in
Devanagari. Checked by `verify/` rows `stt-language` and `stt-fallback`, and by real FLEURS clips (`.100x/run.sh`).

`middleware.ts` checks a signed cookie on the paid routes when `PILOT_MODE=1`.

### 2.4 AI providers and routing

- **Free mode (`AI_PROVIDER=free`, what production runs):** Gnani for speech, one Groq model for chat. There is **no router and
  no answer cross-check** in this mode (every route goes to the single reasoning provider).
- **Sarvam mode:** Sarvam for speech and chat, plus a **cascade router** for hard maths/physics: a cheap model answers, a second
  model from a different family solves in parallel, and agreement is checked (`docs/ROUTER.md`: 97.9% accuracy on a 48-problem
  sample against 91.7% for the cheap model alone, about Rs 0.17 per hard question; small sample, treat as indicative).
- **Prompts** (`lib/prompts.ts`): the teaching rules, the rule that Vigya speaks and writes about herself in the feminine form in
  every language, "reply in the language the student used", script rules (spoken words in the language's own script, numbers
  as words), and an answer format with a `<<SPEAK>>` or `<<NOTES>>` marker that separates the spoken part from on-screen notes.

### 2.5 The knowledge base (`content/`)

- **Notes:** 231 original concept notes (physics, chemistry, biology, maths, plus engineering and CS), each with aliases
  (including Hindi), key formulas, a worked example and a misconception line. 27 were added on 15 Nov for topics previous-year
  questions test. They are LLM-assisted and **not yet expert-reviewed**.
- **Questions:** 185 hand-written practice questions plus **1,631 imported previous-year questions** from community datasets
  (JEE Main, NEET-UG 2016-2024), each tagged with its source, licence and a "community, unverified" flag. Their solutions are
  not shown or indexed when untrusted.
- **Retrieval** (`lib/server/kb-index.ts`, `retrieval.ts`): a prebuilt BM25 inverted index (`content/index.json`, 1.7 MB) loaded
  once per serverless instance; `aliases.json` maps Hindi terms to English; weak matches add a "be careful" note to the prompt.
- Rebuild with `npm run kb:build`; a test fails if `index.json` is stale.

### 2.6 Data

| Store | What | Notes |
|---|---|---|
| Neon Postgres | `pilot_students` (code, caps), `usage_events` (one row per answer, avatar minutes), feedback reports | Over the serverless HTTP driver. A student's limits are cached 30 s per instance. If the DB is down the app **fails open** (keeps teaching) |
| Neon Postgres: accounts | `accounts`, `otp_codes`, `parental_consents`, `account_data` (synced chats, progress, settings) | Phone OTP login; a parent's consent for under-18s |
| Neon Postgres: teachers | `teachers` (incl. `join_code`, `declaration`, `settings` answer mode and hints, `plan` trial and price), `teacher_events` (dashboard and memory), `teacher_flags` (reported answers), `teacher_homework`, `homework_done`, `teacher_student_notes` | Students are a per-teacher anonymous hash |
| Neon Postgres: twins | `teacher_knowledge` (cards), `teacher_interview`, `teacher_threads` (inbox and review) | See `docs/TWIN_PLAN.md` |
| Neon Postgres: cache | `tts_cache` | Spoken audio for repeated voice replies |
| Neon Postgres: cost | `usage_meter` (day, teacher, anonymous student, kind, units) | Measured usage per answer and per spoken sentence, priced at `COST_RATES` in `/admin` (`lib/server/cost-meter.ts`, docs/PILOT.md) |
| `localStorage` | History, progress, preferences (synced to `account_data` when signed in) | Without sign-in: lost on reinstall, not shared between devices |
| Bundle | Knowledge base, ack audio clips, avatar images | Versioned with each deploy |

### 2.7 The voice relay (`services/voice-relay`, new)

A small Node WebSocket service (Docker, Fly.io Mumbai) that exists because **a browser cannot set the headers Gnani and
Sarvam require, and Vercel functions cannot hold WebSockets.** It authenticates the browser with a 60 s HMAC token from
`/api/voice-token`, connects to the vendor with the real key, and forwards audio and events. With `STT_PROVIDER=gnani` it also
re-chunks audio to Gnani's exact 1,024-byte frames and translates Gnani's events into the shape the client already handles.
It keeps no state, logs no audio or text, and enforces connection limits. Details: `services/voice-relay/README.md`.

### 2.8 Operations today

Deploys go from `main` to Vercel production by commit SHA; every pushed branch gets a preview. 448 unit tests (December 2026), a GitHub Actions workflow (`.github/workflows/check.yml`)
and a fake-microphone end-to-end script (`scripts/voice-bench/stream-e2e.mjs`, run by hand, not in CI yet). The pilot is run from
`/admin` and Neon's SQL editor (`docs/PILOT.md`). Errors go to Sentry (privacy filters; see the appendix). **No analytics and no alerting yet** (tech-debt
audit, 3 Nov; CI and Sentry have since been added).

---

## 3. A voice turn, today vs with streaming

```mermaid
sequenceDiagram
  autonumber
  participant S as Student
  participant B as Browser (VAD + turn-taking)
  participant V as Vercel API
  participant R as Voice relay
  participant G as Gnani
  participant L as Groq LLM
  Note over S,L: REST path (production today)
  S->>B: speaks, then pauses
  B->>B: VAD: 650 ms silence = utterance ended
  B->>V: POST /api/stt (whole WAV)
  V->>G: POST /stt/v3 (REST)
  G-->>V: transcript (about 1.1-1.8 s)
  V-->>B: text
  B->>B: sounds finished? if not, keep listening
  B->>V: POST /api/chat (stream)
  V->>L: retrieve notes + stream completion
  L-->>B: first sentence
  B->>V: GET /api/tts/stream (per sentence)
  V->>G: TTS SSE
  G-->>B: audio, plays while the next sentence is fetched
  Note over S,L: Streaming path (built, behind NEXT_PUBLIC_STREAMING_STT=1)
  S->>B: starts speaking
  B->>R: WebSocket PCM frames while speaking
  R->>G: wss + headers, 1024-byte frames
  G-->>R: speech_start / processing / transcript
  R-->>B: vad.speech_start / vad.speech_end / transcript.final
  B->>B: same turn-taking, but transcript is ready sooner
```

Where streaming helps: the audio is already at Gnani while the student is still talking, so the transcript arrives right
after the end of speech instead of after upload plus transcription (REST: about 1.1-1.8 s, documented in
`lib/server/groq-stt.ts` from our own benchmark). Where it does not: the LLM and TTS stages are unchanged, and Gnani sends
**only final transcripts** (no partial words), so there is nothing to display while the student speaks.

**Verified:** the full chain browser to relay to a protocol-faithful fake Gnani server (`dev/mock-gnani-stream.mjs`) in a real
browser with a fake microphone: 153 frames all exactly 1,024 bytes, correct headers, two segments, a mid-sentence pause merged
into one turn, no REST fallback, no acknowledgement clip.
**Not verified:** the real Gnani service (no key in the build environment): its real latency, its transcripts' punctuation (the
turn-taking relies on it), and its concurrent-session cap.

### Turning it on (production)

1. Deploy the relay near users: `services/voice-relay/README.md` (Fly `bom` or any Docker host with TLS). Set on the relay:
   `STT_PROVIDER=gnani`, `GNANI_API_KEY`, `VOICE_RELAY_SECRET`, `ALLOWED_ORIGINS=https://tayyari-eosin.vercel.app`.
2. On Vercel set `VOICE_RELAY_URL=wss://<relay>`, the same `VOICE_RELAY_SECRET`, and **`NEXT_PUBLIC_STREAMING_STT=1`**
   (build-time, so redeploy).
3. A/B it with `?stt=stream` and `?stt=rest` in the page URL before making it the default. If the relay or Gnani fails, the
   client falls back to REST by itself.

---

## 4. What limits us today (honest list)

| Area | Today | Evidence |
|---|---|---|
| Rate limiting | Per-instance memory. On Vercel each warm instance has its own counters, so one abuser spread over instances is barely limited | `lib/server/http.ts`; tech-debt #4 |
| Chat LLM capacity | One Groq model on a free tier, about 30 req/min and 1,000 req/day for the whole account | README (marked unverified) |
| Gnani concurrency | One active request per account; parallel TTS calls got 429. We serialize per instance and retry with jitter, but instances do not coordinate | comment in `lib/server/gnani.ts` (measured) |
| Streaming session cap | Documented to exist, number not published | docs.gnani.ai |
| Gnani price and credits | Not published; "book a demo" | `docs/VOICE-VENDOR-COMPARISON.md` |
| Identity | Shared pilot access codes in a cookie (120 days); no accounts | `docs/PILOT.md` |
| Data durability | History and progress only on the device | tech-debt #7 |
| Quota check cost | Each answer runs a `count(*)` over `usage_events` (cached 30 s per instance) | `lib/server/pilot.ts` |
| Relay | One Fly machine, hard limit 300 connections, capacity per machine never load-tested | `fly.toml` |
| Photos | Disabled unless a vision model is configured (`vision:false` on the current model) | `/api/config` |
| Content | Notes are not expert-reviewed; imported PYQ keys can be wrong | `content/sources.md`, UI labels |
| Compliance | Parental consent is a checkbox, not verifiable consent | tech-debt #9 |
| Visibility | No error tracking, latency metrics or alerts; CI exists but does not run the end-to-end voice test | tech-debt #3; `.github/workflows` |

---

## 5. Latency budget of one voice turn (today)

| Stage | Typical | Source |
|---|---|---|
| End-of-speech detection | 650 ms silence, plus up to 0.7-1.4 s extra only when the sentence sounds unfinished | code, measured in the fake-mic test |
| Speech to text, REST | 1.1-1.8 s Gnani; 0.3-0.9 s Groq Whisper | comment in `groq-stt.ts`, our benchmark |
| Speech to text, streaming | Transcript shortly after the server's own silence timer (we send 300 ms); real number unknown | not measured on the real service |
| Retrieval | milliseconds (in-process BM25) | design |
| LLM first sentence | not measured in this environment; the router doc reports about 2-4 s for Sarvam fast tiers | `docs/ROUTER.md` |
| TTS first audio, SSE | about 0.5 s; REST 1-3.5 s | comment in `gnani.ts` (measured Nov 2026) |
| Acknowledgement clip | plays 350 ms after the turn is committed if the reply has not started | `voice-ack.ts` |

My estimate of "student stops talking to Vigya starts talking" is **about 3-5 s today** (adding the stage numbers above; not measured end to end). ChatGPT-style feel needs that under about
1.5 s, which needs streaming STT, a fast first LLM token, and the first sentence kept short. Sections 8 and 10 cover it.

---

## 6. Security and privacy, as built

- Vendor keys only on the server or relay; the relay logs only duration, audio seconds and close code, never audio or text.
- Pilot cookie is signed (HMAC); admin needs a token; per-student daily caps and avatar minutes are enforced in the database.
- The relay token is a 60 s HMAC with no user data. It is not single-use, so the limits and the origin allow-list bound abuse.
- LLM output is rendered through KaTeX; the audit flagged a vulnerable version, and `package.json` now pins 0.19.1 (past the fixed 0.18.2).
- Users include minors. DPDP Act obligations for under-18s need verifiable parental consent (not done) and clear retention rules.

---

## 7. The scale target: 10,000+ users a day

### 7.1 Assumptions (change these first)

| Input | Base | Why |
|---|---|---|
| Daily active users | 10,000 | the target |
| Share who use voice | 40% (4,000 users) | assumption |
| Voice minutes per voice user per day | 6 | assumption |
| Voice turns per call minute | 2.4 (about 25 s per exchange) | assumption |
| Text users | 60% (6,000), 6 questions each | assumption |
| Share of daily traffic in the busiest hour | 20% (evening, India) | assumption |
| Spoken reply length | about 250 characters per voice turn | assumption (prompt asks for 1-4 sentences) |
| Read-aloud on text answers | 40% of text answers, about 300 characters | assumption |
| LLM tokens per request | 1.5k in, 1k out | `docs/ROUTER.md` assumption |

### 7.2 Load

| Quantity | Per day | Busiest hour | Peak (2x the hour's average) |
|---|---|---|---|
| Voice minutes | 24,000 | 4,800 | |
| **Concurrent voice calls** | | about 80 on average | **about 160** |
| Voice turns | 57,600 | 11,500 | |
| Text answers | 36,000 | 7,200 | |
| **LLM requests** | **about 94,000** | about 18,800 (5.2/s) | **about 10/s** |
| STT requests (REST path) | about 57,600 | | |
| TTS characters | about 19 million | | |

Concurrency needed from vendors at peak: roughly **160 live streaming-STT sessions** and **tens of simultaneous TTS requests**
(each voice reply is 2-4 sentences, each its own request). Compare with today's limits: one active request per Gnani account
and a free-tier LLM. That gap, not CPU, is the scaling problem.

### 7.3 Monthly cost (Rs lakh; reference prices only)

Gnani and Groq-paid prices are not public, so this uses **Sarvam's published price card** (`docs/VOICE-VENDOR-COMPARISON.md`,
checked 3 Nov, excludes GST) as the reference. Treat it as the shape of the bill, not a quote.

| Item | Formula | Rs lakh / month |
|---|---|---|
| STT | 24,000 min/day x 30 x Rs 0.49/min | 3.5 |
| TTS, Bulbul v3 | 19M chars/day x 30 = 570M chars x Rs 3 / 1,000 | 17.1 |
| TTS, Bulbul v4 Flash | same characters x Rs 1 / 1,000 | 5.7 |
| LLM (105b prices) | 94,000/day x Rs 0.0825 x 30 | 2.3 |
| **Total** | v4 Flash TTS / v3 TTS | **about 11.5 / 23** |
| With a 40% TTS cache | | about 9.2 / 16 |
| Hosting (Vercel, relay, Neon, Redis) | | small next to the above; not estimated |
| Hosted avatar (Simli) | about $0.05/min, unverified | **24,000 min/day would be about $36,000/month: keep it a capped perk, not the default** |

Per daily user: about **Rs 90-230 a month**. Levers, biggest first: cache TTS audio and answers; cheaper TTS voice per language
(Tamil lacks a female v4 Flash voice); shorter spoken replies; limit read-aloud; the per-student daily cap that already exists
(30 answers); route easy questions to the cheapest model.

---

## 8. Target architecture

```mermaid
flowchart LR
  subgraph Client["PWA"]
    C["Voice engine + UI"]
  end
  subgraph Edge["Edge / CDN (Mumbai-first)"]
    CDN["Static + audio cache"]
    RL["Rate limit + auth (Redis)"]
  end
  subgraph App["Stateless app tier (autoscaled)"]
    NX["Next.js API routes"]
    GW["AI gateway: routing, failover,\nbudget guard, caches"]
  end
  subgraph Realtime["Realtime tier (autoscaled, multi-region later)"]
    RLY["Voice relay pool\n(WebSocket, stateless)"]
  end
  subgraph Data["Data"]
    PG[("Postgres: users, history,\nusage, consent")]
    RD[("Redis: counters, rate limits,\nsession + answer cache")]
    OBJ[("Object storage: TTS audio cache")]
    VEC[("pgvector: knowledge base")]
  end
  subgraph Vendors["Vendors (each behind an interface, with a second)"]
    STT["STT: Gnani / Sarvam / Whisper"]
    TTS["TTS: Gnani / Sarvam"]
    LLM["LLM: primary + secondary + strong tier"]
  end
  OBS["Observability: errors, latency per stage,\ncost per user, alerts"]

  C --> CDN
  C --> RL --> NX --> GW
  C -- "WebSocket" --> RLY
  RLY --> STT
  GW --> LLM
  GW --> TTS
  GW --> RD
  GW --> OBJ
  NX --> PG
  NX --> VEC
  NX -.-> OBS
  RLY -.-> OBS
  GW -.-> OBS
```

### 8.1 Layer by layer: today to target

| Layer | Today | At 10,000+ users a day | How |
|---|---|---|---|
| **Compute** | Vercel functions, `bom1` | Same model; it scales horizontally. Watch long-lived streaming functions (chat up to 120 s): peak about 10 req/s x 8 s is about 80 concurrent functions, which should be fine but **check the plan's concurrency and duration limits** | Keep stateless; move nothing important into function memory |
| **Rate limiting and quotas** | In-memory per instance | Shared token bucket keyed by user id, device and IP, plus a **global budget guard** that sheds load (never silently) before vendor limits | Redis (Upstash or Vercel KV). The router already has a budget-guard hook (`getBudgetGuard`) |
| **Identity** | Shared pilot codes | Phone-OTP accounts, one session token per user; per-user quotas and plan tiers | Auth service; the same OTP flow carries verifiable parental consent |
| **Database** | Neon HTTP; `count(*)` per quota check | Daily counters in Redis (or a counters table), usage events written asynchronously in batches; indexes on `(student, day)`; a read replica for admin | Neon pooled connection or managed Postgres in `ap-south-1` |
| **History and progress** | `localStorage` | Server-side per user, synced; offline-first cache on the device | Postgres tables plus a small sync endpoint |
| **LLM** | One free-tier Groq model | **Gateway with two providers plus a strong tier for hard questions**, automatic failover on 429/5xx/402, per-request cost accounting, prompt caching. Re-enable the cascade (cheap answer, independent checker, escalation) for hard maths and physics | Paid Groq/Sarvam/other OpenAI-compatible endpoints; `llm.ts` already abstracts providers |
| **Answer cache** | none | Cache normalized (question, language, level) to answer for repeated and previous-year questions; thousands of students ask the same things. Never cache anything personal | Redis with TTL; key includes prompt version |
| **STT** | REST per utterance | **Streaming through a relay pool**, REST as fallback, second vendor ready. Negotiate written concurrency (about 160 live sessions at peak) and a price | Relay behind a load balancer; autoscale on connection count; scale-in drains gracefully |
| **TTS** | Gnani SSE, one request at a time per account | Concurrency in writing from the vendor; **sentence-level audio cache** (hash of text, language, voice, speed) in object storage behind the CDN; pre-render the acknowledgement and common phrases | Estimated 40% saving (`VOICE-VENDOR-COMPARISON.md`) |
| **Knowledge base** | In-bundle BM25 (2,047 docs, 1.7 MB) | Fine up to a few thousand more docs. Beyond about 10-20k docs or when we need semantic search: hybrid BM25 plus vectors in Postgres | pgvector on the same database; build index in CI |
| **Avatar** | Free canvas, optional capped Simli | Keep the free avatar as default; hosted avatar as a capped perk per user per month | Existing caps; budget guard counts avatar minutes |
| **Relay** | 1 machine, 300 connection cap | N machines (start with 3, not 1: availability matters more than capacity at 160 peak), health checks, deploy without dropping calls, multi-region later | Fly or a container service; per-IP and per-user limits |
| **Observability** | `console.error` only | Error tracking, structured logs, **per-stage latency (STT, LLM first token, TTS first audio, end-to-end)**, vendor 429/402 rates, cost per user per day, alerts | Sentry plus a metrics backend; privacy-safe events, no audio or text of minors |
| **Delivery** | Manual deploys; CI runs `npm run check` | Add the fake-mic e2e to CI, preview deployments, staged rollouts, feature flags, instant rollback | GitHub Actions; Vercel previews |
| **Compliance** | Checkbox consent | Verifiable parental consent for under-18s, retention limits, data deletion, vendor data-processing terms, India data residency where possible | OTP flow; legal review |

### 8.2 Reliability: what happens when a vendor fails

| Failure | Today | Target |
|---|---|---|
| Streaming STT down or capped | Falls back to REST for that turn | Same, plus automatic switch to a second STT vendor |
| Gnani TTS 429/402 | Retries, then the browser's own voice | Second TTS vendor; cached audio keeps common phrases working |
| LLM 429 | Text mode answers with the in-browser model; voice says "busy" | Gateway fails over to the second provider before the student notices |
| Database down | Fails open (keeps teaching, no quotas) | Same for reads; quotas move to Redis so a DB blip never matters |
| Relay down | Client falls back to REST | Pool plus health checks; rolling deploys |
| Budget exhausted | Not handled | Global guard degrades gracefully (shorter answers, text only, queue) and alerts a human |

---

## 9. Rollout plan

| Phase | When | Work | Exit test |
|---|---|---|---|
| **0. Switch on streaming** | now | Deploy the relay, set the flag, A/B `?stt=stream` against REST with the pilot group. Add per-stage latency logging first | Streaming is not slower than REST on real calls; fallback verified by killing the relay |
| **1. Make it measurable and safe** | weeks 1-3 | Error tracking, stage latency, cost per user, fake-mic e2e added to CI, Redis rate limits and daily counters, global budget guard, upgrade vulnerable dependencies | A dashboard shows p50/p95 per stage; one abuser cannot burn the budget |
| **2. Remove the vendor bottlenecks** | weeks 2-6 (start the contracts now, they are slow) | Written concurrency and prices from Gnani; second STT/TTS/LLM provider behind the existing interfaces; LLM gateway with failover; TTS audio cache; answer cache | Failover drill passes; cost per voice minute measured |
| **3. Accounts and consent** | weeks 4-8 | OTP login, server-side history, verifiable parental consent, retention rules | Legal sign-off; a user keeps history across phones |
| **4. Prove capacity** | weeks 6-9 | Load test: 2x target (about 320 concurrent calls, 20 LLM req/s) with synthetic audio, using the e2e script as the template; relay pool soak test at 14-minute sessions | No vendor 429 storms; p95 turn latency within target; cost per DAU as modelled |
| **5. Grow and optimize** | after launch | Staged ramp (1k, 3k, 10k DAU), tune caches, cheaper voices per language, expert review of notes, photo questions with a vision model | Unit economics at or under target |

---

## 10. Making it feel like ChatGPT voice (what is left)

Done: no reply or "hmm" until the student has finished; unfinished sentences are held and merged; streaming path built.
Left, in order of effect: **(1)** measure real latency per stage; **(2)** make the first spoken sentence short (a 4-8 word
reaction, already in the prompt) and start TTS on it immediately; **(3)** speculative LLM start while the grace timer runs (built
for the streaming path); **(4)** a faster first-token LLM tier for voice; **(5)** consider a full-duplex or realtime model only if
it supports Indian languages: Haru-4B does not (its page lists nine other languages), and Voice Studio is a desktop production
tool, not a realtime service.

---

## 11. Open questions I could not answer from here

1. Gnani's **concurrent streaming-session cap**, TTS concurrency and price (not published).
2. Gnani's real streaming latency and whether its transcripts carry punctuation (the turn-taking uses it).
3. How many relay connections one machine handles (never load-tested).
4. The Vercel plan's concurrency and function-duration limits for our streaming routes.
5. Real student behaviour: voice share, minutes per call, questions per day. Every number in section 7 moves with these. The
   pilot's `usage_events` table is the first source; add voice-minute tracking.
6. Whether the LLM provider will give written capacity at about 10 requests a second and a stable price.

## 12. Appendix: environment variables

| Name | Where | Purpose |
|---|---|---|
| `AI_PROVIDER` | Vercel | `free` (Gnani + Groq) or `sarvam` |
| `GNANI_API_KEY`, `GNANI_TTS_VOICE`, `GNANI_TTS_SPEED` | Vercel, relay (key only) | Speech |
| `REASONING_API_BASE`, `REASONING_API_KEY`, `REASONING_MODEL` | Vercel | Chat LLM (free mode) |
| `STT_PROVIDER` | Vercel: `gnani` / `groq` / `auto` for REST. Relay: `gnani` / `sarvam` | Which vendor transcribes |
| `REASONING_VISION_MODEL` | Vercel | Photo doubts when the chat model is text-only (production: Groq `qwen/qwen3.8-27b`) |
| `BACKUP_API_BASE`, `BACKUP_API_KEY`, `BACKUP_MODEL`, `BACKUP_VISION_MODEL` | Vercel | Backup AI provider tried when the routed one refuses or fails (any OpenAI-compatible endpoint) |
| `LLM_BACKUP=sarvam` | Vercel | Or: Sarvam chat and glm5.3-flash photos as the backup, on `SARVAM_API_KEY`, even in free mode |
| `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN` | Vercel | Rate limits shared across instances (chat, speech, TTS, transcription, teacher sign-up); fails open |
| `AUTH_SECRET` | Vercel (secret, 16+ characters) | Signs the phone-login session cookie and hashes login codes. Production refuses to sign in without it |
| `MSG91_AUTH_KEY`, `MSG91_OTP_TEMPLATE_ID` | Vercel | Sends login codes by SMS (DLT-approved template with an OTP variable). Without them, production refuses to send codes; development logs them |
| `ACCOUNTS_REQUIRED=1` | Vercel | Paid routes need a phone account whose status is ok (a parent's consent for under-18 students). Turn on only once SMS works |
| `OTP_DEV_ECHO=1` | Local or preview only | Returns the login code in the API response when no SMS provider is set (never in production) |
| `NEXT_PUBLIC_GRIEVANCE_CONTACT` | Vercel | Shown in the parent's consent notice; required before public launch |
| `TTS_CACHE=0`, `TTS_CACHE_MAX_MB` | Vercel | Spoken-audio cache for voice replies (on by default; Neon table `tts_cache`, pruned to 150 MB least-recently-used) |
| `NEXT_PUBLIC_SENTRY_DSN` | Vercel | Error tracking (Sentry org `fixproof-gr`, project `tayyari`). Privacy filters in `lib/sentry-options.ts`: no bodies, cookies, query strings, IPs or typed text; phone numbers masked |
| `SENTRY_AUTH_TOKEN` | Vercel (secret, optional) | Uploads source maps at build time so stack traces show the original code |
| `PILOT_MODE`, `PILOT_SECRET`, `ADMIN_TOKEN`, `DATABASE_URL` | Vercel | Pilot access, admin, Neon |
| `COST_RATES` | Vercel (optional) | JSON, rupees per metered unit (`llm_in_chars`, `llm_out_chars`, `tts_chars`, `stt_seconds`, ...) for the cost view; defaults to Sarvam's card |
| `VOICE_CAP_CHARS` | Vercel (optional) | Monthly paid-speech characters per student per teacher; past it the TTS routes answer 429 and the browser voice speaks. Off by default |
| `VOICE_RELAY_URL`, `VOICE_RELAY_SECRET` | Vercel; secret also on relay | Streaming STT token and endpoint |
| `NEXT_PUBLIC_STREAMING_STT=1` | Vercel, **build time** | Turns streaming STT on |
| `NEXT_PUBLIC_VOICE_ACK`, `NEXT_PUBLIC_VOICE_SPECULATE` | Vercel, build time | Acknowledgement clip; speculative replies |
| `SIMLI_API_KEY`, `SIMLI_FACE_ID`, `NEXT_PUBLIC_AVATAR=simli` | Vercel | Hosted avatar |
| `ALLOWED_ORIGINS`, `MAX_CONNECTIONS`, `MAX_CONNECTIONS_PER_IP`, `MAX_SESSION_MINUTES`, `STT_SILENCE_MS` | Relay | Relay limits and turn timing |
