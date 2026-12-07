# Tech debt audit: Brightor (Vigya)

Audit date: 3 Nov 2026, at commit `fe0492d` (Home / Live / Chats redesign).

**Codebase size (excluding tests):**
| Area | Files | Lines |
|---|---|---|
| `components` | 16 | 2.8k |
| `lib/client` | 9 | 2.5k |
| `lib/ui` | 13 | 2.3k |
| `lib/server` | 4 | 0.8k |
| `app` | 17 | 0.6k |

Unit tests: 81, all passing. There is no CI and there are no end-to-end tests.

Each item is scored with **Priority = (Impact + Risk) × (6 − Effort)**, where every factor is 1–5.

## Prioritised list

| # | Item | Type | Impact | Risk | Effort | Priority | Why it matters to students |
|---|---|---|---|---|---|---|---|
| 1 | **Vulnerable `katex` (<0.18.2) and `postcss`, which `npm audit` rates high.** We render LLM output through KaTeX, so a crafted answer or pasted text could inject markup. | Dependency | 3 | 5 | 1 | **40** | Safety for minors, and trust |
| 2 | **No CI.** No GitHub Actions run typecheck, tests or build on each PR, so merges rely on manual runs. | Infra | 3 | 4 | 1 | **35** | Fewer broken releases during exam season |
| 3 | **No error tracking or product analytics.** There are 4 `console.error` calls and nothing else, so we can't see failed calls, how long speech takes, or which topics students struggle with. | Infra | 4 | 4 | 2 | **32** | We can't improve what we can't see |
| 4 | **Rate limiting is in memory, per serverless instance** (`lib/server/http.ts`). On Vercel this hardly limits anything, so one abuser could burn the Sarvam budget. | Architecture | 3 | 5 | 2 | **32** | Protects costs; keeps the service up for everyone |
| 5 | **Photo doubts don't work** (`vision: false`). Images are dropped unless a vision model is configured, yet photographing a question is how most Indian students ask. | Feature or architecture gap | 5 | 3 | 2 | **32** | The #1 student behaviour (Doubtnut-style) |
| 6 | **Thin content and keyword-only retrieval:** 185 questions, only 12 of them hard; 50 notes; BM25 search; the syllabus is unverified against NTA. | Content or architecture | 5 | 4 | 3 | **27** | JEE Advanced and NEET toppers will notice quickly |
| 7 | **All data lives in `localStorage`** (history, progress, prefs). There are no accounts, no sync between devices, and data is lost on a reinstall or on a shared phone. | Architecture | 5 | 4 | 3 | **27** | Students switch phones; parents want reports |
| 8 | **Untested core:** `voice-session.ts` (1,103 lines), `history.ts`, `use-voice-call.ts` and `ai.ts` have no tests, and nothing tests the whole flow in a browser. | Test | 4 | 4 | 3 | **24** | Voice regressions are the most visible failures |
| 9 | **Parental consent is a checkbox.** The DPDP Rules require verifiable consent for users under 18, with most obligations applying from about May 2027. | Compliance | 3 | 5 | 3 | **24** | Needed before a paid launch |
| 10 | **Outdated README:** it doesn't cover Live, Chats, streaming TTS, `/api/warm` or the voice env vars. | Docs | 2 | 2 | 1 | **20** | Faster onboarding for new contributors |
| 11 | **`voice-session.ts` is a 1,100-line module** mixing mic capture, VAD, STT, LLM streaming, TTS queueing and barge-in. | Code | 3 | 3 | 3 | **18** | Makes the planned move to WebSocket speech-to-text risky |
| 12 | **Two speech code paths:** `speech.ts` and `listen.ts` (Text mode) duplicate logic in `voice-session.ts`. | Code | 2 | 2 | 2 | **16** | The two modes behave differently |
| 13 | **`i18n.ts` is one 1,448-line dictionary** shipped to every page for all 7 languages. | Code / performance | 2 | 2 | 2 | **16** | Extra download on low-end phones and slow data |
| 14 | **Dev pages are public in production:** `/avatar-lab` is open; `/voice-test` is hidden behind an env flag. | Code | 1 | 2 | 1 | **15** | A small polish and security point |
| 15 | **Pending major upgrades:** Next 16, TypeScript 7, katex 0.19. `sarvamai` has a patch release, 1.1.15. | Dependency | 2 | 3 | 3 | **15** | Stay on supported versions |

## Phased plan, done alongside feature work

**Phase 1 (this week, about 1–2 days)**
- Fix #1 by upgrading katex and postcss, then rerun the tests.
- #2: add a GitHub Action running `npm run check`.
- #14: hide `/avatar-lab` in production.
- #10: refresh the README.

**Phase 2 (weeks 1–3, together with the knowledge-base work)**
- #4: move rate limiting to Upstash Redis or Vercel KV, with a daily per-device quota.
- #3: add Sentry (free tier) and privacy-safe events with no PII and no tracking of minors, e.g. PostHog EU/self-hosted: questions asked, topic, speech delays, thumbs up/down.
- #5: turn on a vision model through Sarvam's Token Factory (e.g. `gemma4`), using the same key.
- #6: pgvector on Neon with hybrid search, plus SymPy answer checks (see the research report).

**Phase 3 (weeks 3–6)**
- #7: accounts via phone OTP, with server-side history and progress (Neon Postgres).
- #9: verifiable parental consent built on the same OTP flow.
- #8: Playwright end-to-end test of a voice call using a fake mic, run in CI.
- #11: split `voice-session.ts` into capture, VAD, turn and playback modules before moving to WebSocket STT.
- #12, #13: merge the speech code paths, and load translations per language.

## How to make it more useful for students

These are ranked by expected student value per unit of effort, and some depend on the debt fixes above.

1. **Photo doubts that work** (#5). Snap a question and get steps on screen while Vigya explains. This is the most common way Indian students ask doubts.
2. **Hints first in practice, full solution on request.** Research shows AI that hands out answers raises practice scores but lowers later exam scores; a hint-first tutor avoids this.
3. **Mistake notebook with spaced review.** Every wrong practice answer and every "I didn't get it" in a chat goes into a notebook that comes back after 1, 3 and 7 days. This needs #7 to sync across devices.
4. **Formula board in Live calls.** The voice-mode notes (the key formula and steps) appear as a small card under the avatar, with optional captions. Maths is hard to follow by ear alone.
5. **Harder, verified content** (#6). Add the JEE Advanced and NEET-level problems Vigya is checked against, and show a "Verified" badge when SymPy confirms a numeric answer.
6. **Chapter mastery map.** Show progress per NCERT chapter, built from practice and chats, with "what to study today". Parents get a weekly WhatsApp or email summary, once consent (#9) is in place.
7. **Report-an-answer loop** (#3). One tap flags a wrong answer for expert review; corrected answers become verified content.
8. **Low-data mode.** Text-only replies with voice on tap, practice that works offline (the PWA already caches the app shell), and smaller language bundles (#13).
9. **Forgiving streaks and a daily plan** instead of a streak that breaks. Missing a day shouldn't make a student quit.
