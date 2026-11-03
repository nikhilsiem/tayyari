# Voice / LLM vendor comparison for Vigya

Checked on 2026-11-03 against the vendors' own docs and pricing pages (fetched with curl through the session proxy). Prices are what the pages said on that day and **exclude GST** unless stated. Vigya is a PWA voice tutor for JEE/NEET students in en, hi (incl. Hinglish), ta, te, mr, bn, kn. Today it uses Sarvam `sarvam-105b` (chat), `saaras:v3` (STT) and `bulbul:v3` with speaker `priya` (TTS) from `lib/server/sarvam.ts` and `lib/server/llm.ts`.

All hosts were reachable, including huggingface.co. Two hosts did not give usable pages: `vachana.ai` returned HTTP 500 and `www.vachana.ai` failed at CONNECT with a 502. Gnani's API docs say the API lives at `api.vachana.ai`, so neither blocked host matters for the comparison.

---

## 1. Recommendation

1. **Stay on Sarvam for STT, TTS and LLM.** It is the only vendor here with published prices for all three parts, coverage of all 7 of our languages, free credits (₹100) that also give production rights, and an API that matches the request/response design we already have (a doubt goes in, an answer comes back as text plus audio). Bolna and TaskVox are call-centre agent platforms that bill per minute of an open session. For our usage they cost about 4–10× more, and neither returns the answer text that the board/LaTeX view needs (see below).
2. **Cut TTS cost, which is 80% of the bill.** Bulbul v4 Flash costs ₹1 per 1,000 characters against ₹3 for Bulbul v3, and the request contract is the same. However, **v4 Flash has no female Tamil voice** (the only `ta` personas are Aravind, Gokul and Vijay) and its persona IDs are language-specific (`ritu_hi_edtech`, `kavitha_te_conversation`, …). Use v4 Flash per language where a suitable female persona exists (hi, en, mr, kn, te, bn) and keep `bulbul:v3` + `priya` for Tamil, or for every language if one consistent voice matters more. Add the 40% answer-audio cache: Sarvam's licence lets us keep and replay generated audio for good (see §2.6).
3. **Move STT to `saaras:v4` with `keyterms`** (up to 50 JEE/NEET terms such as "Kirchhoff", "moment of inertia" or "mole fraction"). The price is the same, v4 is now Sarvam's default, and keyterms only work on v4.
4. **Use Sarvam Token Factory for photo questions instead of a second vendor.** `gemma4`, `glm5.3-flash` and `deepseekv4.1-flash-1017` take image input on `https://api.sarvam.ai/v2/chat/completions` with the same key and credits. The reasoning-provider slot in `llm.ts` can point there (details in §2.3).
5. **Gnani: keep it as a fallback to evaluate, not a switch.** Its technical fit is good: all 7 languages, Prisma v3.0 with Hinglish `codemix` and keyterms, and 7 female Timbre v3.0 voices that each speak all 10 languages. But **no price is published anywhere** (gnani.ai/pricing redirects to "book a demo"), there are no published free credits, and the Hugging Face repo contains **no weights**. Get a written quote before doing any work.
6. **Don't use Bolna or TaskVox for Vigya's core loop.** Both bill every minute a session is open, whether the student is reading or the model is thinking. Neither gives the browser the answer text (Bolna's Web Call SDK has no transcript event; TaskVox's widget sends transcripts, but its LLM is not configurable). TaskVox has no custom-LLM option, so the maths reasoning would come from an unknown model.

---

## 2. Sarvam

Sources:
- Pricing, credits and rate limits: https://docs.sarvam.ai/api/getting-started/pricing (and `.md`); index: https://docs.sarvam.ai/llms.txt, https://docs.sarvam.ai/api/llms.txt
- Token Factory: https://docs.sarvam.ai/api/token-factory, https://docs.sarvam.ai/api/token-factory/models, https://docs.sarvam.ai/api/token-factory/responses-api, https://docs.sarvam.ai/api/token-factory/chat-completions
- Sarvam-105B: https://docs.sarvam.ai/api/token-factory/models/sarvam-105b
- API reference: https://docs.sarvam.ai/api-reference/chat/chat-completions-v1, https://docs.sarvam.ai/api-reference/speech-to-text/transcribe, https://docs.sarvam.ai/api-reference/speech-to-text/transcribe/realtime/ws, https://docs.sarvam.ai/api-reference/text-to-speech/convert, https://docs.sarvam.ai/api-reference/authentication
- Models and voices: https://docs.sarvam.ai/api/api-guides-tutorials/models/saaras, https://docs.sarvam.ai/api/api-guides-tutorials/models/bulbul, https://docs.sarvam.ai/api/api-guides-tutorials/text-to-speech/voices
- Streaming STT: https://docs.sarvam.ai/api/api-guides-tutorials/speech-to-text/realtime-streaming, https://docs.sarvam.ai/api/api-guides-tutorials/speech-to-text/streaming-api
- Licensing: https://docs.sarvam.ai/api/getting-started/commercial-licensing
- Voice Agents: https://docs.sarvam.ai/voice-agents/build/voice-language, https://docs.sarvam.ai/voice-agents/why-voice-agents, https://docs.sarvam.ai/voice-agents/deploy/sdks/web

### 2.1 Plans, credits, rate limits

| | Pay as you go | Pro | Growth | Business |
|-|-|-|-|-|
| Monthly fee | none | ₹9,999 | ₹49,999 | ₹1,99,999 (includes the same amount in credits) |
| STT (REST / streaming / batch), per min, billed per second | ₹0.49 | ₹0.45 | ₹0.41 | – |
| TTS Bulbul v3, per 1,000 chars | ₹3.00 | ₹2.85 | ₹2.70 | – |
| TTS Bulbul v4 Flash, per 1,000 chars | ₹1.00 | ₹0.925 | ₹0.85 | – |
| sarvam-105b / sarvam-105b-conversations, per 1M tokens (all plans) | in ₹15, cached in ₹5, out ₹60 | | | |
| Rate limit: STT REST | 60 req/min | 100 | 4,000 | |
| Rate limit: STT WebSocket | 20 concurrent | 100 | 100 | |
| Rate limit: TTS REST/HTTP stream | 60 req/min | 200 | 1,000 | |
| Rate limit: sarvam-105b | 60 req/min | 200 | 300 | |

- **Free credits:** ₹100 for every verified user. They never expire and can be used on any API. A `402 insufficient_quota_error` means the credits are used up; it is not a 429.
- Prices exclude GST. Reasoning tokens are billed as output tokens.
- Rate limits apply per account (all keys share them) as a token bucket. A burst of WebSocket connections opened at once can be rejected with close code `1003` well below the concurrency figures, so space connections out (for example 300 ms apart).

### 2.2 LLM: sarvam-105b

- Endpoint `POST https://api.sarvam.ai/v1/chat/completions`, which serves only `sarvam-105b` and `sarvam-105b-conversations`. `sarvam-105b` is also on `/v2/chat/completions`.
- Auth: header `api-subscription-key: <key>`, or `Authorization: Bearer <key>` (accepted on all endpoints).
- Text only. Context 128K tokens (`-conversations`: 32K, tuned for voice agents).
- `max_tokens` cap on v1: Starter 4096 / Pro 16384 / Business 128000.
- **Maths:** Sarvam reports 98.6 on Math500, 88.3 on AIME 25 (96.7 with tools), 85.8 on HMMT and 69.1 on Beyond AIME. These are the vendor's own figures. Licence Apache 2.0.
- **Thinking is on by default.** Reasoning tokens count against `max_tokens`, and a small budget can produce `finish_reason: "length"` with empty `content`. The docs contradict each other on the default effort: the API reference says `medium`, which is not even in its own enum (`none|low|high|max`); the model page says `low`.

### 2.3 Token Factory and the Responses API

- Same key, SDK and credits as the rest of Sarvam.
- Chat: `POST https://api.sarvam.ai/v2/chat/completions`. Responses: `POST https://api.sarvam.ai/v2/responses`. Both are OpenAI-compatible.
- The Responses API is **stateless**. `store` must be omitted or `false`, and `previous_response_id` or `conversation` returns 400. Message parts use `input_text`. `max_output_tokens` has no default, so unbounded generation is possible: always set it.
- Streams end with `response.completed`, `response.incomplete` or `response.failed`, and there is no `[DONE]` line. Our `parseSSE` would need a separate parser to use this endpoint.
- **Recommendation: keep Chat Completions.** The Responses API adds nothing Vigya needs.

| Model ID | Input | ₹/1M in / cached / out | Notes |
|-|-|-|-|
| `sarvam-105b` | text | 15 / 5 / 60 | Indic + maths; v1 and v2 |
| `sarvam-105b-conversations` | text | 15 / 5 / 60 | v1 only, 32K |
| `glm5.3` | text | 126 / 20 / 390 | strongest reasoning; thinking can't be turned off |
| `glm5.3-flash` | text, **image** | 13.5 / 2.5 / 45 | "reasoning on images" |
| `gemma4` (31B) | text, **image** | 35 / 10 / 90 | doesn't reason unless `reasoning_effort` is set; "fastest with images" |
| `deepseekv4.1-flash-1017` | text, **image** | 25 / 0.5 / 105 | `reasoning_effort: "none"` turns thinking off |
| `deepseekv4-pro` (beta) | text | 115 / 4 / 350 | |
| `kimi-k3` (beta) | text, image, video | 270 / 27 / 1,350 | |
| `mimo-v2.6-flash` (beta) | text, image, audio, video | 12.5 / 0.25 / 25 | cheapest |
| `mimo-v2.6-pro` (beta) | text, image, audio, video | 40 / 0.3 / 80 | |

- Images must be **base64 data URIs** in `image_url`; remote URLs are rejected. Our `ChatMessage.image` is already a data URL.
- Beta models are enabled per API key.
- Rate limit for the "default" models (`gemma4`, `glm5.3`, `deepseekv4.1-flash-1017`): 50/200/1,000 req/min.
- No maths benchmark figures are published for the open-weight models on these pages.

### 2.4 STT: Saaras

- **REST:** `POST https://api.sarvam.ai/speech-to-text`, multipart. Fields: `file` (required), `model`, `mode`, `language_code`, `with_timestamps`, `input_audio_codec` (needed only for raw PCM), and `keyterms` (JSON array, at most 50 terms of up to 64 chars each, **v4 only**).
  - Response: `{request_id, transcript, language_code, timestamps?, language_probability?}`. Clips must be 30 s or shorter.
  - WebM, OGG/Opus, MP4/M4A, WAV and others are accepted.
- **Models:** `saaras:v4` is now the **default** ("recommended, latest"; adds Global English). `saaras:v3` remains available with an identical request and response.
- **Modes:** `transcribe | translate | verbatim | translit | codemix`. The API reference says `mode` is "only applicable when using saaras:v3"; the model guide says it works on both v3 and v4. This doc conflict needs testing before switching to v4 if Hindi `codemix` matters.
- **Realtime WebSocket (new):** `wss://api.sarvam.ai/speech-to-text-realtime/ws`
  - Models: `saaras:v3-realtime` (default, beta) or `saaras:v4`.
  - Auth: `API-Subscription-Key` header, or in browsers the subprotocol `api-subscription-key.<key>`. The key would then sit in the page, so a server relay is still needed.
  - Query parameters: `language_code` (required; `auto` allowed), `stream_type=fast|balanced|simulated`, `mode` (applies to final transcripts only), `endpointing=vad|manual`, `encoding=linear16|linear32|mulaw|alaw` (mono), `sample_rate=8000|16000`, plus VAD settings in ms and `keyterms` (v4).
  - Client sends: `{"event":"audio_input","audio":"<base64>"}`, plus `speech_start`, `speech_end`, `flush`, `config.update`, `end`, `ping`.
  - Server sends: `session.begin`, `vad.speech_start/end`, `transcript.partial`, `transcript.final`, `config.updated`, `pong`, `session.end` (includes `audio_duration_s`, the billed audio), `error {code,is_fatal,message}`.
  - Close codes: `1003` for rate limit, quota or bad key; `1008` for idle.
  - Odia is `or-IN` here but `od-IN` on REST. This does not affect our languages.
- **Legacy WebSocket:** `GET /speech-to-text/ws` takes `saaras:v3` or `saaras:v4`, returns final transcripts only, and uses the message shape `{"audio":{"data","sample_rate","encoding"}}`.
- Price is the same for REST and streaming (₹0.49/min PAYG).

### 2.5 TTS: Bulbul

- `POST https://api.sarvam.ai/text-to-speech` (JSON). There is also HTTP streaming (`/text-to-speech/stream`) and a WebSocket.
- Fields: `text` (at most 2,500 chars on v3 and v4 Flash, 1,500 on v2), `language_code` (11 codes), `speaker`, `pace` (0.5–2.0 on v3/v4), `speech_sample_rate`, `output_audio_codec`, `temperature` (0.01–1, default 0.6; v3/v4 only), `model`, `dict_id` (pronunciation dictionary; v3/v4).
  - Sample rates: 8000, 16000, 22050 (default), 24000, plus 32000/44100/48000 on REST only.
  - Codecs: mp3, wav, aac, flac, linear16, mulaw, alaw. `opus` currently returns a validation error on v3/v4.
  - `pitch`, `loudness` and `enable_preprocessing` are v2 only.
  - Response: `{request_id, audios: [base64]}`.
  - Write numbers above 4 digits with commas.
- **Models:** `bulbul:v4-flash` ("latest, recommended for new integrations", same contract as v3, 222 persona voices), `bulbul:v3` (stable; **still the API default** when `model` is omitted), `bulbul:v2` (legacy).
- **End of life:** Bulbul v3 reaches end of life on **Voice Agents only** on 2026-11-10. The Voice Agents page states that v3 "stays available on the Text-to-Speech API".
- **v3 speakers:** 37 named voices, including `priya`, `ritu`, `neha`, `pooja`, `simran`, `kavya`, `ishita`, `shreya`, `roopa`, `tanya`, `shruti`, `suhani`, `kavitha`, `rupali`.
  - Any v3 speaker works with any of the 11 languages; the docs show `ishita` across all of them.
  - The v3 to v4 mapping is Priya → "Priya - Recovery Agent" (`priya_hi_recovery`) and Shruti → "Shruti - E-Learning Tutor".
- **v4 Flash speakers:** IDs follow the pattern `<name>_<lang>_<style>`. v3 short names such as `priya` are **rejected**. The default is `shubh_enhi_ads`. Female edtech-suitable voices per language:

| Lang | Female v4 Flash personas (edtech first) |
|-|-|
| hi | `ritu_hi_edtech`, `ritu_hi_edtech_bot`, `ishita_hi_edtech`, `sanchita_hi_edtech`, `shruti_hi_edtech`, `kavya_hi_conversational`, `priya_hi_recovery` |
| en | `ritu_en_edtech`, `simran_en_edtech`, `simran_en_edtech_bot`, `payal_en_edtech`, `aparna_en_edtech`, `shabana_en_edtech` |
| enhi (Hinglish) | `ishita_enhi_companion`, `simran_enhi_companion`, `shalini_enhi_companion`, `sanchita_enhi_companion` |
| mr | `ishita_mr_conversational`, `neha_mr_narration`, `ritu_mr_narration`, `mrunal_mr_narration`, `rupali_mr_stories` |
| kn | `chaitra_kn_conversation`, `chaitra_kn_narration`, `suchitra_kn_narration` |
| te | `kavitha_te_conversation`, `pooja_te_conversation` |
| bn | `roopa_bn_conversational` |
| **ta** | **none**: only `aravind_ta_ads/suspense`, `gokul_ta_narration`, `vijay_ta_narration` (all male) |

The docs do not say whether a v4 persona can be used with a different `language_code`, for example `ritu_hi_edtech` for Tamil. This needs a live test.

### 2.6 Licensing (matters for the audio cache)

Audio generated while credits are consumed, including the free ₹100, carries a **perpetual Production License**, and Sarvam assigns the Output to us. Storing answer audio and replaying it to other students is therefore within the licence. Re-selling the voices as a standalone product is not allowed.

### 2.7 Sarvam Voice Agents (Samvaad), for reference

- ₹3.50/min on pay as you go, down to ₹3.00/min on Business. Telephony is billed separately.
- Has a Web SDK. The page tells you to put the key behind your own backend proxy.
- Same per-minute session model as Bolna and TaskVox, so it was not costed as a main option (≈ ₹236 per student per month at 67.5 min).

### 2.8 Our `sarvam.ts` / `llm.ts` against the docs

What matches the current docs exactly:
- TTS body: `text`, `language_code`, `model`, `speaker`, `pace: 1.0`, `speech_sample_rate: 24000`, `output_audio_codec: "mp3"`; response `audios[]`; 2,500-char limit.
- STT multipart: `file`, `model`, `mode`, `language_code`; response `transcript` and `language_code`; 30 s limit; WebM accepted.
- Chat: `/v1/chat/completions`, `api-subscription-key`, `model`, `messages`, `stream`, `temperature`, `max_tokens: 4096` (equal to the v1 Starter cap), `reasoning_effort` values; SSE `delta.content` with reasoning in `delta.reasoning_content`.
- All 7 of our language codes are valid on STT REST and TTS.

**Mismatches and risks, with fixes:**

1. **The env override `SARVAM_TTS_MODEL=bulbul:v4-flash` breaks TTS.** `ttsRequestBody` still sends `speaker: "priya"`, which v4 Flash rejects. Fix: choose the speaker from the model and language, for example:
   ```ts
   const V4_SPEAKER: Partial<Record<LanguageCode, string>> = {
     "hi-IN": "ritu_hi_edtech", "en-IN": "ritu_en_edtech", "mr-IN": "ishita_mr_conversational",
     "kn-IN": "chaitra_kn_conversation", "te-IN": "kavitha_te_conversation", "bn-IN": "roopa_bn_conversational",
   }; // no female ta-IN persona → fall back to bulbul:v3 + priya
   const v4 = model === "bulbul:v4-flash" && V4_SPEAKER[language];
   return { ..., model: v4 ? model : "bulbul:v3", speaker: v4 ? V4_SPEAKER[language] : (envSpeaker || VIGYA.sarvamSpeaker) };
   ```
2. **Reasoning is on by default and shares the 4096-token budget** (`max_tokens` on v1 for the Starter/PAYG plan). If `SARVAM_REASONING_EFFORT` is unset, a long derivation can end with `finish_reason: "length"` and empty `content`; `parseSSE` correctly ignores `reasoning_content`, so the student gets nothing. Fix: send `reasoning_effort: "low"` by default in `sarvamProvider()` (`extra.reasoning_effort = effort ?? "low"`), and treat a stream that produced no content as a failure so the fallback provider runs.
3. **`reasoningVision()` is wrong for Sarvam-hosted models** if the reasoning provider is pointed at Sarvam v2:
   - `/deepseek/` marks `deepseekv4.1-flash-1017` as text-only, but it takes images.
   - `glm5.3` is matched as vision, but it is text-only.
   - Fix: add `glm5\.3(?!-flash)` and drop the bare `deepseek` match for `deepseekv4.1-flash`, or simply set `REASONING_VISION`.
   - Config for vision on Sarvam: `REASONING_API_BASE=https://api.sarvam.ai/v2`, `REASONING_API_KEY=<sarvam key>` (Bearer works), `REASONING_MODEL=gemma4` or `glm5.3-flash`.
4. **The `STT_MODEL` pin is now behind the default.** We pin `saaras:v3`, while the API default is `saaras:v4`, and `keyterms` is v4-only. This is not a bug. To adopt v4: set `model=saaras:v4` and `form.append("keyterms", JSON.stringify([...]))`, then verify that `mode=codemix` is still honoured for `hi-IN` (doc conflict in §2.4).
5. **Comments in the code are out of date.**
   - `llm.ts` says sarvam-105b is "text only", which is still true, but the comment should say that Sarvam also hosts vision models on `/v2`.
   - The note that the shapes were "verified against sarvamai@1.1.14" predates v4 Flash and saaras:v4. Update both.
6. Minor TTS input issue: Sarvam asks for numbers with more than 4 digits to be written with commas ("10,000"). The answer text from the LLM is not normalised for this.

There are no mismatches in endpoint paths, auth headers, field names or response parsing.

---

## 3. Gnani (Vachana / Inya)

Sources:
- API: https://docs.gnani.ai/api/introduction/introduction, https://docs.gnani.ai/api/STT/stt-websocket, https://docs.gnani.ai/api/STT/speech-to-text, https://docs.gnani.ai/api/STT/overview, https://docs.gnani.ai/api/STT/models/overview, https://docs.gnani.ai/api/STT/languages, https://docs.gnani.ai/api/STT/limits
- TTS: https://docs.gnani.ai/api/TTS/available-voices, https://docs.gnani.ai/api/TTS/tts-inference, https://docs.gnani.ai/api/TTS/tts-websocket
- Indexes: https://docs.gnani.ai/llms.txt, https://docs.gnani.ai/llms-full.txt
- Hugging Face: https://huggingface.co/gnani-ai/vachana (now redirects to `gnani-ai/gnani`), https://huggingface.co/api/models/gnani-ai/gnani
- Pricing attempts: https://gnani.ai/pricing (redirects to https://www.gnani.ai/book-demo), https://inya.ai/pricing (redirects to the gnani.ai home page), https://docs.inya.ai (redirects to docs.gnani.ai), https://app.vachana.ai and https://app.gnani.ai (login SPAs)

- **Base URL:** `https://api.vachana.ai`. Auth header `X-API-Key-ID` (a missing or bad key gives 401). Keys are generated at app.gnani.ai/voice.
- **STT models:**
  - Prisma v2.5 (default): one language per request.
  - Prisma v3.0 (`model=prisma-v3.0`): `indic-auto` detection or 1–4 candidate languages, `codemix` and `transliterate` output, `keyterms` (up to 200), `topic`, `previous_text`, `speaker_names`.
  - The `/stt/v3` path version is not the model version.
- **Languages:** bn, en (accepts Hindi–English mixed speech, output in Latin script), gu, hi, kn, ml, mr, pa, ta, te. **All 7 of ours are covered.**
- **REST STT:** `POST /stt/v3`, multipart with `audio_file` (required, at most 30 s; wav/mp3/ogg/flac/aac/m4a), `language_code` (required), `model`, `format=verbatim|transcribe|codemix`, `itn_native_numerals`, `keyterms`, `topic`, `previous_text`. **WebM is not listed** among the accepted formats; our browser recorder produces WebM.
- **STT WebSocket:** `wss://api.vachana.ai/stt/v3/stream`.
  - **All configuration goes in upgrade headers**: `x-api-key-id`, `language_code`, `model`, `format`, `keyterms`, `x-sample-rate` (8000/16000/44100/48000), and the VAD settings `x-vad-threshold`, `x-min-silence-ms`, `x-min-speech-ms`, `x-min-segment-ms`, `x-max-speech-s`, plus `x-idle-timeout-sec`. Browsers cannot set these headers, so a **server relay is required**, as the docs themselves say.
  - Audio: raw PCM s16le binary frames of **exactly 1,024 bytes** (512 samples), sent at real-time pace (one every 32 ms at 16 kHz), with no bursts.
  - Server messages are JSON with a `type` field: `connected` (echoes the config), `processing` (end of speech detected), `transcript {text, detected_language_code?, audio_duration_ms, segment_id, segment_index, latency}`, `error`, `settings_updated` (after an `update_settings` control frame).
  - **No partial transcripts.** There is one final transcript per VAD segment.
  - Sessions are capped at 15 minutes (close code `1001`). A bad header closes the connection with `1008`.
- **Latency:** "P95 ~200 ms for STT" (vendor's figure). Per-segment `latency` is reported in each transcript message.
- **TTS:** `POST /api/v1/tts/inference` (also SSE and WebSocket). Body: `{text, voice, model, language, speed (0.85–1.15), audio_config{sample_rate, num_channels, sample_width, encoding, container}}`. Some accounts are limited to one active request (429 `RATE_LIMITED`).
  - **Timbre v3.0**: 13 voices, each speaking all 10 languages, with audio tags such as `<pauses>` and `<laugh>`. **Female: Shivani, Lakshmi ("storytelling and e-learning narration"), Kalpana, Chetana, Vasudha ("narration and e-learning"), Riyaa, Tarika.**
  - **Timbre v2.5**: 42 voices, one preferred language each. Female examples: Tamil Asmita/Trisha/Brinda/Vedika/Noopur; Telugu Suhana/Lehara/Lavanya/Yukti/Varuni; Kannada Saanvi; Marathi Zahira; Bengali Kirra; Hindi Nalini/Bhavna/…; English Kaveri/Trupti/Devika; Hinglish Poorvi (`hi-en`).
  - Timbre v2.0 is deprecated.
- **Rate limits:** not published; the docs say "available at app.gnani.ai … will be listed on this page later".
- **Pricing and free credits: not published anywhere reachable.** The docs mention only `402 Insufficient credit`; the HF README says "sign up at gnani.ai or email speechstack@gnani.ai". **Unverifiable.**
- **Hugging Face:** `huggingface.co/gnani-ai/vachana` redirects to `gnani-ai/gnani`. It is public, not gated, and tagged `license: apache-2.0`, but the README states "**No model weights are shipped** … All inference happens on Gnani's servers". The repo holds only a `transformers` pipeline wrapper (`pipeline.py`, `configuration_gnani.py`, `config.json`) that calls the paid API. The Apache-2.0 licence covers that wrapper code, **not any open weights**. Self-hosting is not possible.

---

## 4. Bolna

Sources:
- Pricing docs: https://www.bolna.ai/docs/get-started/what-it-costs, https://www.bolna.ai/docs/pricing/call-pricing, https://www.bolna.ai/docs/pricing/preferred-models, https://www.bolna.ai/docs/pricing/pilot-plan
- Pricing page: https://www.bolna.ai/pricing (docs.bolna.ai and bolna.ai/docs both redirect to www.bolna.ai/docs)
- Web Call SDK: https://www.bolna.ai/docs/developer-resources/sdks/web-call, https://www.bolna.ai/docs/developer-resources/sdks/web-call-api
- Providers: https://www.bolna.ai/docs/speech-to-text, https://www.bolna.ai/docs/text-to-speech, https://www.bolna.ai/docs/language-models, https://www.bolna.ai/docs/custom-llm-inference
- Full docs: https://www.bolna.ai/docs/llms-full.txt

- **Per-minute breakdown.** A call costs Voice AI (STT + LLM + TTS) + telephony + Bolna platform fee.
  - **Voice AI: flat $0.06/min (₹5.52)** on pay as you go, as long as all three models are on the "preferred" list.
  - Larger top-ups bring this down to about **4.51¢**; tiers are $15, $60, $150, $300, $600, $1.5K and $3K.
  - **Pilot plan:** $300 for 6,500 min (≈4.6¢) or $500 for 12,000 min (≈4.2¢), 25 concurrent calls, billed in 30-second pulses.
  - **Platform fee $0.02/min** (docs FAQ), added on top. Telephony is billed per minute by the carrier; web calls should not use telephony, but this is not stated explicitly.
  - Billing is in USD and prepaid from a wallet. GST treatment is not stated.
  - **$5 free credits** on signup.
- **Preferred models (inside the flat rate):**
  - STT: Deepgram nova-2/nova-3, Azure, **Sarvam `saarika:v2.5`, `saaras:v2.5`, `saaras:v3`, `saaras:v4`**, ElevenLabs `scribe_v2_realtime`, `stt-rt-v5`.
  - LLM: only OpenAI / Azure OpenAI minis (`gpt-4.1-mini`, `gpt-4o-mini`, `gpt-5-mini`, `gpt-5.4-mini`, `gpt-5-nano`, `gpt-5.4-nano`, `gpt-5.6-luna`).
  - TTS: ElevenLabs flash/turbo/multilingual/v3-conversational, **Sarvam `bulbul:v2/v3/v4-flash`**, Cartesia sonic, Azure neural, `maya`.
- **Other providers:**
  - STT: Deepgram Flux, OpenAI Realtime, AssemblyAI, Gladia, Smallest, Soniox, Gemini.
  - TTS: AWS Polly, Deepgram, Kalpa Labs, Navana, Rime, Smallest, Soniox, custom TTS.
  - LLM: OpenRouter, DeepSeek, Anthropic, Gemini, and **any OpenAI-compatible custom endpoint** (Groq, Cerebras, Together, Fireworks, Baseten, Modal, Nebius, Simplismart, self-hosted), so `sarvam-105b` could be wired in.
  - Using a non-preferred model (for example our own Sarvam-105B) takes that component off the flat rate. **On the Basic plan, BYOK for any one component moves the whole call to base usage pricing.**
- **Indian languages:** this depends on the chosen STT/TTS provider. With the Sarvam transcriber and Bulbul, all 7 of ours are covered.
- **Browser option:** **Web Call SDK `@bolna/web-call` v3.0.1** (WebRTC/Opus).
  - Our backend mints a single-use session (`POST https://api.bolna.ai/web-call/session` with `Authorization: Bearer bn-…` and `{agent_id, user_data}`), which expires in about 120 s.
  - Browser events: `state-change`, `media-permission`, `call-start`, `call-end`, `error`, `volume-level`. **There is no transcript or text event**, so the page cannot show the worked solution live; transcripts are only available afterwards through the executions API.
  - The v1 raw-WebSocket library (16 kHz PCM) still works.
- **Fit for Vigya:** poor. Billing runs per session minute; maths would come from mini models unless we pay for a custom LLM; and there is no live text for the board view.

---

## 5. TaskVox (taskvox.in)

Sources:
- https://taskvox.in/llms.txt, https://taskvox.in/pricing, https://taskvox.in/developers, https://taskvox.in/api/docs, https://taskvox.in/blog/ai-voice-agent-for-website, https://taskvox.in/compare
- Widget script https://taskvox.in/public/widget/voice.js, saved as data to `/tmp/claude-0/-home-user-signal-mvp/39552708-be85-5334-b553-47c04a836bc3/scratchpad/taskvox/voice.js` and read only (never executed)
- The token API was **not called**.

- **Widget:** `<script src="https://taskvox.in/public/widget/voice.js" data-token-url="/api/taskvox-token" data-label="…" data-position="left" data-color="#…">`, or call `window.TaskVoxVoice.start()` / `.end()` from JS. The UI is in shadow DOM.
- **Token:** our server calls `POST https://taskvox.in/api/calls/web/token` with header `X-API-Key: tvx_…` and body `{"agentId":"…"}`, and receives `{token, ws_url, expires_in}`. The token lasts 5 minutes, works for one agent, and can be restricted to an allowed-websites list. The widget uses `ws_url` if present, otherwise `wss://taskvox.in/ws/web-call?token=<token>`.
- **WebSocket protocol** (from voice.js):
  - Upstream audio: **raw PCM s16le, mono, 16 kHz**, sent as binary frames of 1,024 samples (2,048 bytes) from an AudioWorklet. The AudioContext is created at `sampleRate: 16000`, with echo cancellation, noise suppression and AGC on.
  - Downstream audio: **binary frames of PCM s16le 16 kHz**, or JSON `{type:"audio", data:<base64 PCM16>}`.
  - JSON messages: `status {status: "thinking"|"speaking"|other}`; **`transcript {role:"user"|"agent", text, partial}`** (the widget shows only finals, but partials exist); `greeting {text}`; `error {message, fatal}`; `end`.
  - Client to server: binary audio, plus `{"type":"end"}` before a 1000 close.
  - **Text transcripts of both sides are sent.**
- **Pricing:**
  - 1 min = 10 credits. Rate by recharge size: ₹4/min (₹100–1,000), ₹3/min (₹1,001–5,000), ₹2.5/min (₹5,001–10,000), ₹2/min (₹10,001–50,000). Plus 18% GST.
  - **Premium Voice** uses 15 credits/min, i.e. 1.5× (₹3–6/min).
  - Website chats use the "same per-minute credits, **billed per started minute**". The widget itself is free.
  - **100 free credits** (10 minutes) on signup. Credits never expire. No monthly fee.
- **Languages:** Hindi, English, Tamil, Telugu, Marathi, Gujarati, Bengali, Kannada, Malayalam, Punjabi. All 7 of ours are covered.
- **Custom LLM: not offered or documented.** There is no BYOK, and the STT/LLM/TTS vendors are not disclosed. Pages advertise "no API keys and no separate AI, voice and telephony vendors".
- **Fit for Vigya:** no. The product is built for lead qualification and sales calls (campaigns, Hot/Warm/Cold lead labels, 8 am–8 pm IST calling). We could not choose the reasoning model, and there is per-minute rounding.

---

## 6. Cost model: one active student per month

Assumptions:
- 90 doubts a month. Each doubt: 15 s spoken question, about 300 characters of spoken answer, about 3k LLM tokens, split as 2,000 input + 1,000 output (output includes reasoning).
- Session-billed platforms: about **45 s of open session per doubt** (15 s question + ~22 s of answer audio for 300 chars + ~8 s for turn-taking and thinking), which is 67.5 min a month.
- The 40% cache applies to answer **audio** only. If a cache hit also skips the LLM, subtract about ₹3.2 more from rows a and b.
- Sarvam figures are pay-as-you-go list prices, ex-GST.
- 1 USD = ₹92, the rate implied by Bolna's own "$0.06 = ₹5.52".

| Option | Breakdown per student-month | Total, no cache | Total, 40% audio cache |
|-|-|-|-|
| **(a) All-Sarvam, Bulbul v3 (today)** | STT 22.5 min × ₹0.49 = ₹11.03; TTS 27,000 chars × ₹3/1k = ₹81.00; LLM 90 × (2k × ₹15/M + 1k × ₹60/M) = ₹8.10 | **₹100.12** | **₹67.72** (TTS ₹48.60) |
| (a′) All-Sarvam, Bulbul v4 Flash | TTS 27,000 × ₹1/1k = ₹27.00 | **₹46.12** | **₹35.33** |
| **(b) Gnani STT + Sarvam TTS (v3) + LLM** | 22.5 min × G (Gnani ₹/min, **unpublished**) + ₹89.10 | **₹89.10 + 22.5·G** | **₹56.70 + 22.5·G** |
| (b′) same with Bulbul v4 Flash | | ₹35.10 + 22.5·G | ₹24.30 + 22.5·G |
| **(c) Bolna web call** (preferred models, $0.06 + $0.02 platform fee) | 67.5 min × $0.08 (₹7.36) | **₹496.8** | ₹496.8 (cache not applicable) |
| (c′) Bolna Pilot 12k min ($0.042 + $0.02) | 67.5 × ₹5.70 | ₹385.0 | same |
| **(d) TaskVox, ₹4/min tier** (one widget session per doubt, so 90 started minutes) | 90 × ₹4 | **₹360** (₹424.8 incl. GST) | same |
| (d′) TaskVox, ₹2/min tier (recharge above ₹10k) | 90 × ₹2 | ₹180 (₹212.4 incl. GST) | same |
| (d″) TaskVox, one continuous session (68 started min) | ₹4 / ₹2 tier | ₹272 / ₹136 | same |
| Reference: Sarvam Samvaad voice agents | 67.5 × ₹3.50 | ₹236.3 | same |

Notes:
- Option (b) beats (a) only if Gnani STT costs less than **₹0.49/min**. Even at G = 0, STT is only about 11% of the all-Sarvam bill. **STT vendor choice is not where the money is; TTS is.**
- LLM sensitivity: if all 3k tokens were output, the LLM line would be ₹16.20 instead of ₹8.10.
- Moving to the Pro plan (₹9,999 a month) only pays off above roughly 1,000–2,000 active students, because the per-unit savings are small (TTS ₹3.00 → ₹2.85).
- Per-minute platforms also bill time the student spends listening or reading with the session open. The per-doubt figures above are lower bounds for (c) and (d).
- With 18% GST: (a) ₹118.1 / ₹79.9; (a′) ₹54.4 / ₹41.7. Bolna's GST treatment for USD billing is not stated.

---

## 7. Still unverifiable

- **Gnani:** STT and TTS prices, free credits and rate limits are not published. Pricing redirects to "book a demo", and the dashboards need a login. Needs a quote from speechstack@gnani.ai.
- **Gnani:** whether REST STT accepts WebM/Opus. It is not listed, so test it or transcode to OGG/WAV.
- **Sarvam:** whether `mode` (in particular `codemix`) is honoured on `saaras:v4` REST. The reference and the guide disagree.
- **Sarvam:** whether a v4 Flash persona (for example `ritu_hi_edtech`) can speak another `language_code` such as `ta-IN`. Not documented.
- **Sarvam:** the default `reasoning_effort` on v1 (`medium` per the reference, `low` per the model page) and its real token cost per answer.
- **Sarvam:** the open-weight models' maths quality on JEE problems and their photo-OCR quality. No benchmarks are published on the docs pages.
- **Bolna:** whether web calls carry any telephony charge, how the platform fee rounds for short web calls, and whether GST is added to USD invoices.
- **TaskVox:** which STT/LLM/TTS it uses, end-to-end latency, and whether a custom prompt can produce LaTeX-free spoken maths. Nothing is documented, and the token API was deliberately not called.
- All latency figures are the vendors' own (Gnani "P95 ~200 ms STT"). None were measured.
