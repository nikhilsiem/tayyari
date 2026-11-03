# Model router for hard questions

Status: implemented behind `ROUTER_MODE` (default `cascade`; `simple` restores the old keyword heuristic).
Code: `lib/server/router.ts`, `router-classify.ts`, `verify.ts`, wiring in `llm.ts` (`chooseRoute`, `streamChat`) and `app/api/chat/route.ts`.
Evidence: `scripts/eval/` (read `scripts/eval/README.md` first). Everything below is measured on a small sample; see the limits.

## What was measured

60 JEE Advanced problems (JEEBench, MIT licence; 5 per subject x answer type), each sent once to every tier with a bare
solver prompt (`solverMessages` in `verify.ts`). The run was cut short when the Sarvam account ran out of credits (HTTP 402),
so 50-55 problems per tier finished; the comparison below uses the 48 that every tier answered.
Cost uses Sarvam rupee prices taken from search snippets. **They are unverified:** the Token Factory API returns no prices and
`/v2/models` has no price field. Re-check them on the Sarvam dashboard, put the real numbers in `scripts/eval/prices.json`
and re-run `run.mjs --report` and `policy.mjs`.

| Tier (model) | Accuracy, same 48 problems | Rs per problem | s per problem (p90) | Replies cut off at max_tokens |
|---|---|---|---|---|
| fast (sarvam-105b-conversations) | 81% | 0.10 | 3.7 (7) | 5 of 55 |
| 105b-low (sarvam-105b, reasoning_effort low) | 96% | 0.26 | 52 (102) | 1 of 50 |
| 105b-med (sarvam-105b, medium) | 94% | 0.25 | 50 (79) | 2 of 51 |
| glm-flash (glm5.3-flash) | 92% | 0.03 | 4.0 (7) | 0 of 55 |
| ds-flash (deepseekv4.1-flash-1017) | 96% | 0.15 | 18 (30) | 0 of 54 |
| glm (glm5.3) | 94% | 1.16 | 35 (106) | 3 of 52 (each cost about Rs 6) |

With 48 problems, one problem is 2 points and the 95% interval is about +/-7 points, so **the five reasoning tiers are
statistically tied**. Cost and latency decide, not accuracy. glm5.3 is dominated: the same accuracy at 4-40x the cost with a
100 s tail. Per tier results: `scripts/eval/results/results-main.md`.

Agreement between two different models was a strong signal of correctness in this sample:

| First answer | Checker | Both agree | Correct when they agree | They disagree | First was right when they disagreed |
|---|---|---|---|---|---|
| glm-flash | fast | 40 | 39 (97%) | 9 | 4 |
| glm-flash | ds-flash | 47 | 46 (98%) | 6 | 1 |
| glm-flash | 105b-low | 45 | 44 (98%) | 4 | 0 |

## Policy

Hard question = `classifyDifficulty()` score >= 4 (rules only, synchronous, 0 ms). Everything else, voice mode and photos
take the old path unchanged (fast model ~2 s; photos to `sarvam-vision`).

1. **First tier** `glm5.3-flash` streams the tutor answer (about 4 s).
2. **Checker** `sarvam-105b-conversations` solves the bare question in parallel (non-streamed, max 3000 tokens).
3. `verify()` compares the two final answers. Agreement: a one-line note, done (cost about Rs 0.16). Disagreement (about 15%
   of hard questions in the replay): the strong tier `deepseekv4.1-flash-1017` re-solves and streams after a visible note.
4. No parsable answer from the checker, or no answer within 8 s: the first answer is released unchecked (never blocks).

Replay on the recorded answers (`scripts/eval/results/policy-main.md`): accuracy 97.9% vs 91.7% for glm-flash alone, 1
silent error (both cheap tiers agreed and were wrong), 15% escalated, Rs 0.17 and 6.7 s (p90 18 s) per hard question.
This combination was picked among about 100 replayed combinations on 48 problems, so its accuracy is optimistic; the reasons
to prefer it are structural (4 s first token, a checker from a different model family, a Rs 0.2 escalation, never glm5.3).

### Monthly cost, 300 questions with 20% hard (LLM only)

240 ordinary doubts x Rs 0.0825 (assumed 1.5k tokens in, 1k out on the fast tier) + 60 hard x Rs 0.17 = **about Rs 30**.
If the classifier flags 40% as hard it is about Rs 35. With `ROUTER_FIRST_TIER=deep` (Sarvam 105B first, glm-flash checks) it is
about Rs 40 but hard answers take ~50 s. Sending all hard questions to glm5.3 would be about Rs 97. These are model-price
arithmetic, not an invoice; voice minutes (TTS/STT) are separate and were the bigger budget risk in the research report.

## UX: how the "double check" works without making the student wait

* Only the part of the reply before `<<SPEAK>>` is streamed live; the short spoken summary after the marker is held back.
* The checker runs in parallel from t=0, so it normally finishes before the first answer ends (extra wait: zero; capped at 8 s).
* Agree: note "Cross-checked" + the held spoken summary. Disagree: the student has already read answer 1; a note says it is
  being re-solved, answer 2 streams below it, and answer 1's spoken summary is dropped (the client sees exactly one `<<SPEAK>>`).
  The wait for answer 2 is the strong tier's latency (about 20 s) with answer 1 on screen.
* No client change is needed. The notes are English only for now (`NOTE_*` in `router.ts`); they should go through i18n.
* `X-Vigya-Router` response header: `cascade`, `simple` or `voice`. The outcome (`checked`, `escalated`, `unchecked`, ...)
  is logged as `[router]` and passed to `StreamChatOptions.onCascade`.

## Flags

| Variable | Default | Meaning |
|---|---|---|
| `ROUTER_MODE` | `cascade` | `simple` = old `isHardQuery` routing, no cross-check |
| `ROUTER_FIRST_TIER` | `flash` | `deep` streams sarvam-105b first (slow, Indic-tuned) |
| `ROUTER_LLM_CLASSIFIER` | off | `1` lets the fast model break ties on borderline questions (8 tokens, 1.5 s timeout) |
| `SARVAM_FLASH_MODEL`, `SARVAM_STRONG_MODEL` | glm5.3-flash, deepseekv4.1-flash-1017 | tier model overrides |

If `REASONING_API_*` is configured it becomes the escalation tier instead of `deepseekv4.1-flash-1017`.

## Budget guard (interface only)

`setBudgetGuard({ authorize, record })` in `router.ts`. `authorize` runs once per hard question before any paid call and returns
`full`, `no-escalation` or `fast-only` (answer from the fast model only). `record` receives the estimated INR. The default
allows everything. `/api/chat` passes the optional `x-vigya-student` header as `studentId`; there is no quota store yet.

## Classifier

Rules in `router-classify.ts`: JEE Advanced wording, a solve verb with 3 or more numbers, length, topic keywords, LaTeX density,
multiple-choice stems, minus points for short or conceptual messages. On the 60 JEEBench problems: 46 hard, 11 borderline, 3
easy. On `content/questions.json`: 27 of 173 difficulty-1/2 items are called hard (a harmless misroute: about Rs 0.17 and
a ~4 s first token instead of ~2 s); 3 of 12 difficulty-3 items are hard. The LLM tie-break is **off**: its benefit was not
measured (the credits ran out), and a borderline question already gets a fast, cheap answer.

## Verifier

`verify.ts`: extracts the final option letters or number (`FINAL ANSWER:`, `**Final answer:**`, `\boxed{}`), compares samples,
and re-computes plain arithmetic chains in the working with a hand-written parser (no `eval`, no dependency). On the 300
recorded answers every non-truncated reply parsed. The arithmetic re-check is only a small confidence penalty; it was not
shown to catch real errors in this data.

**Later step, not built: a SymPy sandbox** (a Vercel Python function) to check symbolic and multi-step results (integrals,
limits, equation systems, stoichiometry). It would sit after `verify()` with the same `{answer, agreed, confidence}` contract.

## Retrieval and the pgvector step

Added now: concept notes in the unit of the best hits get a 1.25x boost, and one concept note is always kept in the top k when
the query matched anything (`retrieval.ts`). Not added: a vector database. The pgvector step needs: Postgres with the
`vector` extension (Neon supports it); a table of chunks (id, kind, subject, unit, text, embedding vector(1024)); an
embedding model (BGE-M3 hosted, or any multilingual one) and a one-off job to embed `content/*.json`; an HNSW index; a query
embedding per student question (extra 100-300 ms, so only for text mode); reciprocal-rank fusion with the existing BM25;
and an eval of retrieval on real Hinglish questions before switching it on.

## Limits and next steps

* 48-60 problems: +/-7 points; tiers are tied. JEEBench is public (2016-2023) so contamination may inflate every score;
  the real JEE Advanced 2024-2025 papers are not in the sample.
* Scoring is exact for letters and integers, 2 decimals or 0.5% for decimals; a few parser or tolerance disagreements are possible.
* The eval prompt is English and bare. **Not measured** (credits ran out): glm5.3-flash and deepseekv4.1-flash as *tutors* (Hindi,
  Tamil, Telugu... , the `<<SPEAK>>` format, the `**Final answer:**` line), time to first token on the real tutor prompt,
  3-sample self-consistency, and the LLM classifier. Run `scripts/eval/e2e-chat.ts` and
  `run.mjs --tiers glm-flash --limit 24 --samples 3` after topping up. If glm-flash tutors badly in some language, set
  `ROUTER_FIRST_TIER=deep`; the better fix is "solve then explain": solve with the flash tier, then let the fast Sarvam model
  explain the verified solution in the student's language.
* Prices are unverified (see above).
