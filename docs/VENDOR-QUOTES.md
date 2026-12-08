# Vendor quotes for the tutor pilot (draft request)

What we ask each vendor to price, and the numbers behind it. A person sends these and records the answers here; the
prices below are list prices from docs/ARCHITECTURE.md 7.3, not quotes.

## Usage per active student per month

| Item | Value | Where it comes from |
|---|---|---|
| Questions | 60 (about 2 a day) | **assumption**, to be replaced by the pilot's `questions_per_student` (CSV in `/admin`) |
| Voice share | 30% (18 voice turns) | **assumption**, the dashboard's "by voice" share replaces it |
| Prompt sent to the chat model | 7,400 characters (about 1,850 tokens) per answer | **measured**: `usage_meter` after 441 local answers, December 2026 (system prompt, notes, conversation) |
| Answer written by the model | 1,200 characters (about 300 tokens) | **assumption**: the local run used a stand-in model |
| Spoken characters per voice turn | 300 | **assumption** (1 to 4 short sentences) |
| Transcribed speech per voice turn | 4 seconds | **estimate**: a 60-character question at 14 characters a second |

## Cost per active student at list prices, worked by hand

Rates (`COST_RATES` defaults): chat Rs 0.0000083 a character, speech Rs 3 per 1,000 characters, transcription Rs 0.49 a minute.

| Part | Sum | Rupees |
|---|---|---|
| Chat | 60 x (7,400 + 1,200) = 516,000 characters x 0.00000825 | 4.26 |
| Speech | 18 x 300 = 5,400 characters x 0.003 | 16.20 |
| Transcription | 18 x 4 = 72 s = 1.2 min x 0.49 | 0.59 |
| **Total** | | **21.05** |

Speech is three quarters of the cost. What brings it under Rs 20:
- A monthly speech budget per student (`VOICE_CAP_CHARS=4000`): speech at most Rs 12, total at most **Rs 16.85**. Past it the
  browser's own voice speaks, for free and with a worse voice.
- The spoken-audio cache: each 10% of characters served from it saves Rs 1.62. `/admin` shows the hit rate.
- Today's free tiers (Groq, Gnani) cost nothing in cash: this is the price of the same usage on paid plans.

## What to ask each vendor

Volumes per month, for 200 active students (the pilot: 5 tutors, 40 each), 2,000 and 10,000:

| | 200 | 2,000 | 10,000 |
|---|---|---|---|
| Chat input (tokens) | 22 million | 222 million | 1.1 billion |
| Chat output (tokens) | 3.6 million | 36 million | 180 million |
| Speech (characters) | 1.1 million | 10.8 million | 54 million |
| Transcription (minutes) | 240 | 2,400 | 12,000 |
| Busiest hour (questions) | 100 | 1,000 | 5,000 |

The busiest hour assumes a quarter of a day's questions land in one evening hour (**assumption**). At 10,000 students that
is about 1.4 questions a second, each needing about 2,150 tokens.

Questions for every vendor:
1. Price per unit at each volume, and the committed-spend discount, in rupees with GST shown apart.
2. Rate limits on the plan that price is for: requests and tokens (or characters) a minute, and concurrent streams.
3. Latency to the first token or first audio from Mumbai at the busiest hour, and the uptime commitment.
4. Indian languages covered (English, Hindi, Tamil, Telugu, Marathi, Bengali, Kannada) and the voices for each.
5. Data: where it is processed and stored, retention, and whether it is used for training (students are minors).
6. A free or startup credit, and its end date.

Vendors to ask: chat (Groq, Sarvam, one other OpenAI-compatible host), speech and transcription (Gnani, Sarvam).

## What the local peak test showed

`npm run peak` against this app on a laptop-class machine, with a stand-in model: 30 students, 20 seconds, 439 answers
(about 20 a second), first byte p50 162 ms and p95 1.4 s, no errors. The app itself is not the limit at these volumes; the
vendors' rate limits are, which is why question 2 matters. Run the same test on the vendor's paid sandbox before the pilot
grows past one batch.

## Answers

| Vendor | Date | Price | Limits | Notes |
|---|---|---|---|---|
| | | | | |
