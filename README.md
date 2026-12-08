# Brightor — Vigya, your AI tutor

Vigya is a voice tutor for Indian JEE, NEET and Class 9–12 students. Students ask a doubt by voice, text or a photo of the question in **English, Hindi, Tamil, Telugu, Marathi, Bengali or Kannada**. She explains it with step-by-step working on screen (KaTeX) and speaks a short summary while her photo avatar's lips move.

## Run with Docker (one command)

```bash
docker compose up --build     # then open http://localhost:3000
```

No `.env` is needed: the app starts, shows the home screen and a yellow **"API key not set"** banner. In that state chat runs on the in-browser model (WebGPU) and speech on the browser's own recogniser. `/live?demo=1` and `/chat?demo=1` show a scripted call and chat that need nothing at all.

For the real voice (Gnani speech in 7 Indian languages + Groq `gpt-oss-120b`), `cp .env.example .env`, fill `GNANI_API_KEY` and the three `REASONING_API_*` values, and run `docker compose up --build` again. The optional streaming speech relay starts with `docker compose --profile streaming up`.

## Run it (Node)

```bash
npm install
cp .env.example .env.local   # every key is optional
npm run dev                  # http://localhost:3000
npm run check                # typecheck + tests + production build
```

**With no keys** everything runs free in the browser: an in-browser LLM (WebLLM with Qwen3, which needs WebGPU) and the browser's built-in speech recognition and voices.
**With `SARVAM_API_KEY`** Vigya uses Sarvam AI: `sarvam-105b` for answers, Saaras v3 for speech-to-text (code-mix mode for Hinglish) and the Bulbul v3 female voice "priya".
**With `REASONING_API_*`** hard maths and physics questions go to a stronger OpenAI-compatible model (for example Groq `openai/gpt-oss-120b`). Photo questions need a vision-capable model there.
**With `TASKVOX_*`** the server can mint TaskVox web-call tokens (`/api/taskvox-token`) for an optional live-call mode. The UI for it is not wired yet.

## Free mode vs Sarvam mode

One flag, `AI_PROVIDER=free|sarvam` (default **free**).

| | `free` (default) | `sarvam` |
| --- | --- | --- |
| Speech to text / text to speech | Gnani (`GNANI_API_KEY`), else the browser | Sarvam (`SARVAM_API_KEY`) |
| Chat LLM | `REASONING_API_BASE`, `REASONING_API_KEY`, `REASONING_MODEL` (e.g. Groq `openai/gpt-oss-120b`), else the in-browser model | Sarvam, with the cascade router |
| Photos | the reasoning model only if it can see images | Sarvam vision |
| Streaming STT relay | off (`/api/voice-token` returns 503) | optional |

In free mode Sarvam is never called, even if `SARVAM_API_KEY` is set. `GET /api/config` reports what is really available so the app picks the right fallbacks. If the model provider returns 429, text mode answers with the in-browser model and voice mode says "I'm busy, please try again in a minute". To go back to Sarvam, set `AI_PROVIDER=sarvam`.

Free-tier limits (unverified, check before relying on them): Groq allows about 30 requests/minute and 1,000 requests/day for the whole account, shared by every student. Gnani's price and free credits are not published; watch usage. Do not use the Gemini free tier for students: it logs prompts for training and is not suitable for minors' data.

## Map

| Path | What |
|---|---|
| `app/page.tsx`, `components/AskVigya.tsx` | Ask screen: mic, text, photo, streamed answer, speech, avatar |
| `components/Avatar.tsx` | Photo-style canvas avatar: lip movement from the audio level, blinks, idle motion |
| `app/avatar-lab` | Calibrate the mouth and eye boxes when you swap in a real portrait |
| `app/practice` | Practice bank (185 original questions) with solutions |
| `app/api/{chat,tts,stt,config}` | Server proxies; API keys never reach the browser |
| `lib/prompts.ts` | Vigya's teaching instructions and answer format (`<<SPEAK>>` marker) |
| `lib/server/` | Provider routing, Sarvam client, BM25 retrieval over `content/`, rate limits |
| `lib/client/` | Browser side: `askVigya`, WebLLM fallback, `speak` (with level signal), `listen` |
| `lib/persona.ts` | Teacher personas (Phase 2 adds more here) |
| `content/` | Syllabus, questions, concept notes (original; see `content/sources.md`) |
| `app/teach`, `app/t`, `app/api/teachers` | Teachers: create and manage an AI teacher, the share page students open, teacher APIs |
| `lib/twin.ts`, `lib/server/teacher-knowledge.ts`, `lib/server/twin-*.ts` | Teacher twins: knowledge cards, interview, background checks (`docs/TWIN_PLAN.md`) |
| `docs/` | Architecture, twin plan, product and tech-stack research. Start with `CLAUDE.md` at the root |

## Swapping in Vigya's real portrait

Put a front-facing, evenly lit, closed-mouth photo at `public/avatar/vigya.jpg`. It must be AI-generated or used with the person's written consent. Open `/avatar-lab`, align the mouth and eye boxes, then paste the JSON into `VIGYA` in `lib/persona.ts`.

## Before a public launch

- Have a subject expert review `content/`. The syllabus lists were not checked against the official NTA/NCERT PDFs.
- Replace the consent checkbox with verifiable parental consent (DPDP Rules), and fill in the grievance contact on `/privacy`.
- Test the real microphone, Sarvam voice and WebLLM on low-end Android phones.
