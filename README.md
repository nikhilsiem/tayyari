# Tayyari — Vigya, your AI tutor

Vigya is a voice tutor for Indian JEE, NEET and Class 9–12 students. Students ask a doubt by voice, text or a photo of the question in **English, Hindi, Tamil, Telugu, Marathi, Bengali or Kannada**. She explains it with step-by-step working on screen (KaTeX) and speaks a short summary while her photo avatar's lips move.

## Run it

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
| `docs/` | Product and tech-stack research |

## Swapping in Vigya's real portrait

Put a front-facing, evenly lit, closed-mouth photo at `public/avatar/vigya.jpg`. It must be AI-generated or used with the person's written consent. Open `/avatar-lab`, align the mouth and eye boxes, then paste the JSON into `VIGYA` in `lib/persona.ts`.

## Before a public launch

- Have a subject expert review `content/`. The syllabus lists were not checked against the official NTA/NCERT PDFs.
- Replace the consent checkbox with verifiable parental consent (DPDP Rules), and fill in the grievance contact on `/privacy`.
- Test the real microphone, Sarvam voice and WebLLM on low-end Android phones.
