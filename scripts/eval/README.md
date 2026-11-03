# Hard-question evaluation

Measures which model tier to use for difficult JEE Advanced style questions, and what it costs.

| File | What it is |
|---|---|
| `data/jeebench-sample.json` | 60 problems (5 per subject x answer type) drawn with a fixed seed from JEEBench, with the MIT licence text |
| `fetch-jeebench.mjs` | Downloads the full 515-problem set into a new empty directory (untrusted data, unzipped with `python3 -I`) |
| `sample-jeebench.mjs` | Redraws the committed sample from the full set |
| `run.mjs` | Runs problems through tiers, scores them, writes `results/` |
| `policy.mjs` | Replays the cascade of `lib/server/router.ts` over a finished run without any API calls |
| `e2e-chat.ts` | A few real calls through `POST /api/chat` to check streaming, notes and latency |
| `results/` | `raw-<run>.jsonl` (every API reply), `results-<run>.json` / `.md`, `policy-<run>.md` |

## Licence and use

JEEBench is MIT licensed (Chandak et al., EMNLP 2023, github.com/dair-iitd/jeebench). The licence covers the dataset, not the
exam papers, whose copyright stays with the IITs. The sample is for **internal evaluation only**. It must not be imported by the app,
added to `content/`, or shown to students.

## Running

```bash
# 1. (optional) the full set
NODE_USE_ENV_PROXY=1 NODE_EXTRA_CA_CERTS=/root/.ccr/ca-bundle.crt node scripts/eval/fetch-jeebench.mjs /tmp/jeebench-full
node scripts/eval/sample-jeebench.mjs /tmp/jeebench-full/data/dataset.json 5

# 2. estimate first, then run (real paid calls; the key comes from .env and is never printed)
node --no-warnings scripts/eval/run.mjs --estimate
NODE_USE_ENV_PROXY=1 NODE_EXTRA_CA_CERTS=/root/.ccr/ca-bundle.crt \
  node --no-warnings --env-file=.env scripts/eval/run.mjs --name main --concurrency 16 --max-calls 360 --max-inr 500
# self-consistency on the cheap tier: samples 1 and 2 on 24 problems
... run.mjs --name main --tiers glm-flash --limit 24 --samples 3

# 3. reports without API calls
node --no-warnings scripts/eval/run.mjs --name main --report
node --no-warnings scripts/eval/policy.mjs main
```

`run.mjs` resumes from `raw-<run>.jsonl`, so an interrupted run costs nothing extra. It needs Node 22.18 or later (it imports
`lib/server/verify.ts` directly, which is why that file has no imports and uses only erasable TypeScript).

## Scoring

The final answer is parsed by `lib/server/verify.ts` (`FINAL ANSWER:` line, then `\boxed{}`, then "Answer:").
Option answers must match as a set of letters (no partial credit); integers must match exactly; numeric answers must agree to
2 decimals or 0.5 %. Empty or cut-off replies (`finish_reason: length`) count as wrong but are recorded.
Prices in `results-*.json` come from `DEFAULT_PRICES` in `run.mjs` (override with `scripts/eval/prices.json`).
