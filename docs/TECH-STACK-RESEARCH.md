# AI Tutor MVP: stack research (JEE/NEET, Class 9-12, Indic voice avatar)

Date: 2026-11-03. Scope: web/PWA, "hybrid" (Sarvam when `SARVAM_API_KEY` is set, free/open/on-device fallback otherwise).

## How this was verified (read first)

The research session's network sandbox **blocked direct access** to docs.sarvam.ai, sarvam.ai, huggingface.co, openrouter.ai, ai.google.dev, console.groq.com, bhashini.gitbook.io and webllm.mlc.ai. Three kinds of evidence were used instead, and each claim below is tagged:

- **[SDK]** Read directly from an official, freshly published package: `sarvamai@1.1.14` (Sarvam's official JS SDK, published 2026-10-30), `@mlc-ai/web-llm@0.2.87` (2026-10-30, prebuilt model table), `@huggingface/transformers@4.3.2`, `@met4citizen/talkinghead@1.8.2`, `wawa-lipsync`, `streamdown`, `@streamdown/math`, `kokoro-js`. These are generated from or maintained alongside the vendor's API spec, so they are strong evidence for endpoints, field names, enums and limits.
- **[npm]** Version and licence from registry.npmjs.org (fetched 2026-11-03).
- **[GH]** Read from raw.githubusercontent.com (Piper VOICES.md, a Bhashini client).
- **[search]** From web-search summaries of official pages, not opened directly. **Treat these as UNVERIFIED** and re-check before you launch, especially prices and rate limits.
- **[memory]** From prior knowledge, not re-checked. **UNVERIFIED.**

To finish verification, allow `docs.sarvam.ai`, `huggingface.co`, `openrouter.ai`, `ai.google.dev` and `console.groq.com` in the session network settings and re-check the items marked [search] and [memory].

---

## 1. Sarvam AI APIs

### Common
- REST base URL: `https://api.sarvam.ai` [SDK: `SarvamAIEnvironment.Production.base`]
- WebSocket base URL: `wss://api.sarvam.ai` [SDK]
- Auth header: `api-subscription-key: <key>` [SDK `HeaderAuthProvider`]. Some endpoints (voice cloning) also accept `Authorization: Bearer <key>`. Whether chat accepts Bearer is not verified.
- WebSocket auth from a browser: the SDK sends the key as a WebSocket **subprotocol** `api-subscription-key.<key>` [SDK]. Doing that in the browser exposes the key, so **proxy the WebSocket through your own API server**.
- Official SDKs: `npm i sarvamai@1.1.14` (TS) and `pip install sarvamai`.
- Free credits: ₹1,000 on signup per the current pricing page; an older docs page says ₹100 [search]. Starter plan is about 60 req/min, with sarvam-105b at 30-40 req/min and bulbul:v3 possibly 30 req/min on Starter [search].

### 1a. Speech-to-text: Saaras (Saarika has been dropped)
- `POST https://api.sarvam.ai/speech-to-text`, sent as `multipart/form-data` [SDK]
  - `file` (required): WAV/MP3/AAC/AIFF/OGG/OPUS/FLAC/MP4/M4A/AMR/WMA/WebM/PCM. Use 16 kHz mono for best results. Raw PCM must be 16 kHz and needs `input_audio_codec`.
  - `model`: `saaras:v3` (the SDK calls it "default, recommended") or `saaras:v4` ("latest", global and Indian English plus 22 Indic languages) [SDK].
  - `mode`: `transcribe` (default), `translate` (to English), `verbatim`, `translit` (romanised), or `codemix` (English words in Latin script, Indic words in native script). **Use `codemix` for Hinglish students.** [SDK; the doc comment says mode applies to saaras:v3]
  - `language_code`: `unknown` (auto-detect), `hi-IN`, `en-IN`, `ta-IN`, `te-IN`, `mr-IN`, `bn-IN`, `kn-IN`, plus `ml-IN gu-IN pa-IN od-IN as-IN ur-IN ne-IN kok-IN ks-IN sd-IN sa-IN sat-IN mni-IN brx-IN mai-IN doi-IN` [SDK].
  - REST is for clips **under 30 s**. Longer audio goes through the Batch job API [SDK doc comment].
  - Response: `{ request_id, transcript, timestamps?, language_code?, language_probability? }` [SDK].
- `saarika:*` model IDs are **no longer in the SDK enum**. `saaras:v2.5` survives only on `POST /speech-to-text-translate`. Do not build on Saarika.
- Streaming: `wss://api.sarvam.ai/speech-to-text/ws?language-code=hi-IN&model=saaras:v3&mode=codemix&sample_rate=16000&input_audio_codec=...&high_vad_sensitivity=true&vad_signals=true&flush_signal=true` [SDK query params]. There is also `/speech-to-text-realtime/ws` with `model`, `mode` and `sample_rate`, and `/speech-to-text-translate/ws`.
- Price: **₹0.49/min pay-as-you-go** (about ₹29.4/hour), billed per second. Pro is ₹0.45/min and Growth ₹0.41/min. The same rate covers REST, streaming and batch; diarisation is ₹0.59/min [search: sarvam.ai/api-pricing, docs pricing].

### 1b. Text-to-speech: Bulbul
- `POST https://api.sarvam.ai/text-to-speech`, JSON body [SDK]:
  ```json
  { "text": "...", "language_code": "hi-IN", "model": "bulbul:v3", "speaker": "priya",
    "pace": 1.0, "temperature": 0.6, "speech_sample_rate": 24000, "output_audio_codec": "mp3" }
  ```
  - `model`: `bulbul:v3` (stable, **API default**), `bulbul:v4-flash` (latest, same contract, catalogue of 200+ persona voices), or `bulbul:v2` (legacy) [SDK].
  - **Character limit per request: 2,500 for v3 and v4-flash, 1,500 for v2** [SDK]. For numbers over 4 digits, add commas (for example `10,000`).
  - `language_code`: `hi-IN en-IN ta-IN te-IN mr-IN bn-IN kn-IN` plus `ml-IN gu-IN pa-IN od-IN` (11 in total) [SDK].
  - `pace` ranges 0.5-2.0 on v3/v4. `temperature` ranges 0.01-1.0 (default 0.6). `pitch`, `loudness` and `enable_preprocessing` work **only on v2** [SDK].
  - `speech_sample_rate`: 8000/16000/22050 (default)/24000; 32000/44100/48000 work on REST only [SDK].
  - `output_audio_codec`: `mp3`, `wav`, `aac`, `flac`, `linear16`, `mulaw` or `alaw`. **`opus` currently returns a validation error on v3/v4** [SDK].
  - `dict_id` sets a pronunciation dictionary (v3/v4). Use it for terms like "NEET", "mole", or "sin θ" [SDK].
  - Response: `{ request_id, audios: string[] }`, where each entry is **base64 audio** that you decode before playing [SDK].
- Streaming:
  - `POST /text-to-speech/stream` returns binary audio.
  - `wss://api.sarvam.ai/text-to-speech/ws?model=bulbul:v3&send_completion_event=true` takes messages `{type:"config"}`, `{type:"text"}`, `{type:"flush"}` and `{type:"ping"}` [SDK].
- **Speakers valid for bulbul:v3** (lowercase, case-sensitive) [SDK]: shubh (default), aditya, ritu, priya, neha, rahul, pooja, rohan, simran, kavya, amit, dev, ishita, shreya, ratan, varun, manan, sumit, roopa, kabir, aayan, ashutosh, advait, anand, tanya, tarun, sunny, mani, gokul, vijay, shruti, suhani, mohit, kavitha, rehan, soham, rupali.
  - The API docs do not list gender for v3 voices. **Female by name (unverified): ritu, priya, neha, pooja, simran, kavya, ishita, shreya, roopa, tanya, shruti, suhani, kavitha, rupali.** Listen to them and pick one. Suggested shortlist: `priya`, `ritu`, `kavya`, `shreya`.
  - bulbul:v2 female voices (gender stated in the SDK): anushka (v2 default), manisha, vidya, arya.
- **bulbul:v4-flash persona IDs** take the form `<name>_<lang>_<style>`; v3 short names are not valid there [SDK]. EdTech personas found in the enum: `ritu_en_edtech`, `simran_en_edtech`, `aparna_en_edtech`, `payal_en_edtech`, `shabana_en_edtech`, `ishita_hi_edtech`, `ritu_hi_edtech`, `sanchita_hi_edtech`, `shruti_hi_edtech`, `kalpit_en_edtech` (male).
  - Personas per language: en 62, hi 116, enhi 13, mr 9, ta 4, te 4, kn 4, bn 3. Female examples: `kavitha_te_conversation`, `pooja_te_conversation`, `chaitra_kn_conversation`, `ishita_mr_conversational`, `roopa_bn_conversational`.
  - Whether one persona can speak other `language_code`s is not verified.
  - **Recommendation:** use `bulbul:v3` with one female v3 voice (for example `priya`) across all 7 languages. This keeps one consistent "tutor" voice. Evaluate v4-flash `*_edtech` personas later.
- Price: **Bulbul v3 ₹30 per 10K characters** (₹3/1K); Bulbul v2 ₹15 per 10K [search]. **The bulbul:v4-flash price was not found** (UNVERIFIED).

### 1c. Chat completions
- `POST https://api.sarvam.ai/v1/chat/completions` serves **only `sarvam-105b` and `sarvam-105b-conversations`** [SDK].
  - Request fields follow the OpenAI shape: `messages, model, temperature, top_p, reasoning_effort (none|low|high|max), max_tokens, stream, stop, n, seed, frequency_penalty, presence_penalty, tools, tool_choice, response_format` [SDK]. Streaming returns `ChatCompletionChunk`s.
- `POST https://api.sarvam.ai/v2/chat/completions` also hosts third-party open models [SDK]: `sarvam-105b`, `glm5.3`, `glm5.3-flash`, `gemma4`, `deepseekv4.1-flash-1017` (beta), `deepseekv4-pro` (beta), `kimi-k3` (beta), `mimo-v2.6-flash` (beta) and `mimo-v2.6-pro` (beta). Several of these have reasoning on by default; useful for hard maths with one vendor.
- `POST /v2/responses` is an OpenAI Responses-style API with the same model list [SDK].
- OpenAI compatibility: the schema is OpenAI-compatible, so you can use the `openai@7.47.0` SDK with `baseURL: "https://api.sarvam.ai/v1"` and `defaultHeaders: {"api-subscription-key": KEY}`. Whether Bearer auth works for chat is UNVERIFIED; use the header.
- `sarvam-m` and `sarvam-30b` are **not** in the current SDK enums. Price for `sarvam-105b` per a third-party tracker of the docs page (2026-10-15 cut): **₹15/M input, ₹5/M cached input, ₹60/M output** [search, UNVERIFIED].

### 1d. Translation
- `POST https://api.sarvam.ai/translate`, JSON body: `{ input, source_language_code ("auto" or a code), target_language_code, model: "mayura:v1" | "sarvam-translate:v1", mode?, speaker_gender?, output_script?, numerals_format? }` [SDK].
- Max input: **1,000 chars (mayura:v1), 2,000 chars (sarvam-translate:v1)** [SDK].
- Response: `{ request_id, translated_text, source_language_code }`.
- Price: **₹20 per 10K characters** for both models [search].
- Also available: `/transliterate` and language identification [SDK].

## 2. Bhashini / ULCA
- Who can use it: the APIs are free and open to developers, startups and companies after registering at bhashini.gov.in [search; no official 2026 startup programme page found]. Expect government-portal friction: slow approval, variable uptime, and no SLA unless you sign an MoU.
- Signup [search, GitHub clients]:
  1. Register on the Bhashini/ULCA portal.
  2. Get the **User ID** (My Profile) and generate a **ULCA API key**.
  3. Call the pipeline-config endpoint to get the inference key and service IDs.
- Endpoints (from working third-party clients [GH], not official docs):
  - Config: `POST https://meity-auth.ulcacontrib.org/ulca/apis/v0/model/getModelsPipeline` with headers `userID`, `ulcaApiKey`. Body: `{"pipelineTasks":[{"taskType":"asr"},{"taskType":"translation"},{"taskType":"tts"}],"pipelineRequestConfig":{"pipelineId":"64392f96daac500b55c543cd"}}` (the MeitY public pipeline). The response gives `serviceId` per language and the `pipelineInferenceAPIEndPoint` with its `inferenceApiKey`.
  - Inference: `POST https://dhruva-api.bhashini.gov.in/services/inference/pipeline` with header `Authorization: <inferenceApiKey>`. Body: `pipelineTasks` with `config.serviceId`, `language.sourceLanguage`, plus `audioFormat` and `samplingRate` for ASR, and `inputData.audio[].audioContent` (base64) or `inputData.input[].source`. TTS returns base64 WAV.
- Verdict: a good **free middle tier** for ASR, MT and TTS when there is no Sarvam key, but it needs server-side calls (the key is a secret). **Do not make it the only fallback**, because availability is uncertain. Mark it optional.

## 3. On-device / in-browser options

### 3a. WebLLM: `@mlc-ai/web-llm@0.2.87` (Apache-2.0)
- Requires WebGPU. That means Chrome/Edge 113+ on desktop and Chrome Android 121+ on recent Qualcomm/ARM GPUs. iOS Safari has WebGPU only from iOS 26 [memory].
- Model IDs below are exact strings from the 0.2.87 prebuilt table [SDK]. "VRAM" is the table's `vram_required_MB`. Download size is roughly 55-60% of VRAM at q4 [memory, approximate].

| model_id | VRAM MB | low_resource | Notes |
|---|---|---|---|
| `Qwen3-1.7B-q4f16_1-MLC` | 2037 | yes | Best small all-rounder; thinking mode is strong on school maths (MATH-500 ≈ 90 in thinking mode [memory]). About 1 GB download. |
| `Qwen3-4B-q4f16_1-MLC` | 3432 | yes | Laptops; good JEE-level reasoning in thinking mode, but slow. About 2.3 GB. |
| `Qwen3.5-2B-q4f16_1-MLC` | 2245 | no | Newer generation; benchmark quality unverified. |
| `Qwen3.5-0.8B-q4f16_1-MLC` | 1629 | yes | Phones; weak maths. |
| `Qwen2.5-Math-1.5B-Instruct-q4f16_1-MLC` | 1630 | — | Maths specialist (MATH ≈ 75 CoT [memory]); English/Chinese only, poor at conversation and Indic languages. |
| `gemma3-1b-it-q4f16_1-MLC` | 711 | yes | Tiny; better multilingual coverage but weak maths. |
| `gemma-4-E2B-it-q4f16_1-MLC` | 3387 | no | Multilingual; heavier. |
| `Llama-3.2-1B-Instruct-q4f16_1-MLC` / `Llama-3.2-3B-Instruct-q4f16_1-MLC` | 879 / 2264 | yes | Fine for chat, weak at maths. |
| `Phi-4-mini-instruct-q4f16_1-MLC` | 3438 | no | Good maths, English only. |

- All of these have `context_window_size` 4096 in the table. Plan for short contexts.
- Indic-language generation from 1-4B models is mediocre. A practical pattern is:
  1. Translate the question to English (Sarvam/Bhashini, or skip that step for Hinglish).
  2. Have the small model solve it in English with LaTeX.
  3. Have the tutor "speak" a short summary in the target language.
- **Recommended fallback LLM: `Qwen3-1.7B-q4f16_1-MLC` (phones and low-end laptops) and `Qwen3-4B-q4f16_1-MLC` (laptops with 8 GB+ RAM).** Offer the download only on Wi-Fi.

### 3b. transformers.js: `@huggingface/transformers@4.3.2` (Apache-2.0)
- Architectures present in the web bundle [SDK]: `whisper`, `wav2vec2`, `moonshine`, `vits` (MMS-TTS), `speecht5`, `qwen3`, `gemma3_text`, `lfm2`, `voxtral`, `supertonic`, `chatterbox`. No Parakeet or Indic Conformer.
- ASR in the browser: `onnx-community/whisper-base` or `whisper-small` (multilingual). Hindi is usable; Tamil, Telugu, Kannada and Marathi are poor at small sizes [memory]. Use it only as a last resort; prefer the Web Speech API on Android.

### 3c. Browser Web Speech API
- `SpeechRecognition` (Chrome uses `webkitSpeechRecognition`) on **Android Chrome** sends audio to Google's servers. It is free, needs network, and accepts BCP-47 `lang` values `hi-IN ta-IN te-IN mr-IN bn-IN kn-IN en-IN` [memory; MDN confirms the API, the language list is unverified]. Hinglish is recognised under `hi-IN` (Devanagari output) or `en-IN`.
  - Not available in Firefox. iOS Safari support goes through Siri dictation and is patchy.
- `speechSynthesis` on Android uses the **system TTS engine (Google Speech Services)**, which ships voices for hi-IN, bn-IN, ta-IN, te-IN, mr-IN, kn-IN, gu-IN and ml-IN. They often need an on-demand voice-data download [memory]. Desktop Chrome has "Google हिन्दी" only; Indian English comes from "Google UK/US English" or OS voices.
  - **The voice list is unknown until `voiceschanged` fires.** You cannot pick gender reliably (Android exposes `hi-in-x-hia-local` style names). Test on real devices.
  - Lip-sync limitation: `speechSynthesis` output **cannot be routed into Web Audio**, so audio-driven lip-sync does not work with it. Use the `boundary` events (word timing) or a fake mouth animation.

### 3d. Open-source Indic TTS

| Option | Languages (of our 7) | Female voice | Runs where | Licence |
|---|---|---|---|---|
| **AI4Bharat Indic Parler-TTS** (`ai4bharat/indic-parler-tts`, about 0.9B) | All 7 plus English | Divya (hi, recommended), Anu (kn, recommended), Sunita (mr); Jaya (ta), Lalitha (te), Aditi (bn) per third-party listings | GPU server (too slow on CPU; not in the browser) | Apache-2.0 [search]; gated on HF (accept terms) |
| **IndicF5** (`ai4bharat/IndicF5`) | 11 Indic languages, including all 6 of ours | Voice cloning from a reference clip (use a consented clip only) | GPU server | MIT per third party [search, UNVERIFIED] |
| **Piper** | **Hindi only** (`hi_IN-priyamvada-medium` female, `hi_IN-pratham-medium` male); also ml_IN, ne_NP. No ta, te, mr, bn or kn. | priyamvada | Browser via `@mintplex-labs/piper-tts-web@1.0.5` (MIT) or a cheap CPU server | Per-voice model card; check before use [GH] |
| **Kokoro-82M** | Hindi voices `hf_alpha`, `hf_beta` exist in Python/ONNX [memory] | yes | **`kokoro-js@1.2.1` ships English voices only** (no h* voices in the package) [SDK] | Apache-2.0 |
| **MMS-TTS (VITS) via transformers.js** | `Xenova/mms-tts-hin` exists; for others convert `facebook/mms-tts-{tam,tel,mar,ben,kan}` with Optimum | Single neutral voice, robotic | Browser, 16 kHz output | **CC-BY-NC-4.0: not usable commercially** [memory] |

- Recommendation: no free browser TTS covers all 7 languages with one female voice. The fallback order should be:
  1. Android `speechSynthesis` (free, all 7 languages, voice varies).
  2. Piper `hi_IN-priyamvada` in the browser for Hindi when there is no system voice.
  3. Optional: self-host Indic Parler-TTS on a small GPU (for example a spot T4/L4) for consistent "Divya"-style voices.

### 3e. Open-source Indic ASR
- **IndicConformer** (`ai4bharat/indic-conformer-600m-multilingual`, MIT, 22 languages) [search].
  - Not a transformers architecture; needs ONNX Runtime plus a custom preprocessor.
  - A community int8 ONNX build is about 0.62 GB, so this is server-side (CPU works for short clips).
  - Per-language small models (for example `indicconformer_stt_hi`) have Sherpa-ONNX mobile exports.
  - A browser WASM build was not found.
- **Whisper large-v3 / large-v3-turbo**: good for Hindi/Hinglish and en-IN, weaker for Dravidian languages and Bengali. Server or GPU.
- **MMS-1B-all ASR**: CC-BY-NC, so avoid.
- Recommendation: the free path uses Web Speech `SpeechRecognition`. Self-host IndicConformer only if needed.

## 4. Talking avatar (no per-minute fees)

| Library | npm@version | Licence | Type | Fit |
|---|---|---|---|---|
| **Custom 2D SVG/Canvas mouth driven by amplitude** (Web Audio `AnalyserNode` RMS → 3-4 mouth shapes plus blink) | none | yours | 2D | **Simplest and most robust. Language-agnostic, so it works for Tamil, Telugu and others.** About 100 LOC. |
| `wawa-lipsync` | 0.0.2 | MIT | Audio→viseme (`connectAudio(<audio>)`, `processAudio()` per frame) | Language-agnostic; very early (0.0.x). Good upgrade for drawn visemes. |
| `@met4citizen/talkinghead` | 1.8.2 | MIT | 3D (three.js, GLB with ARKit/Oculus visemes) | Rich, but text-driven lip-sync modules exist only for en, de, fi, fr, lt and pt_br. For Indic audio use `speakAudio` with your own visemes, or `@met4citizen/headaudio@1.0.0` (MIT, audio-worklet viseme detection). The example avatar is CC-BY-NC. Ready Player Me avatars face service shutdown risk [memory]. Heavier on low-end phones. |
| Rive (`@rive-app/react-canvas@4.38.0`) | 4.38.0 | MIT runtime (editor is SaaS) | 2D state machine | Very nice 2D; feed a `mouthOpen` number input from amplitude. Needs a designer-made .riv file. |
| Live2D (`pixi-live2d-display-lipsyncpatch`, `untitled-pixi-live2d-engine@1.4.0`) | — | MIT wrappers; **Cubism SDK is proprietary** (free for small businesses under a revenue threshold) [memory] | 2D anime-style | Licence friction; skip for the MVP. |

- **Recommendation:** start with a 2D illustrated Indian woman tutor (SVG layers: face, 4 mouth shapes, eyes) driven by Web Audio amplitude from the Sarvam/Piper audio. When `speechSynthesis` is the voice, drive the mouth from `boundary` events plus a sine "talking" loop. Upgrade path: Rive with a `mouthOpen` input, then `wawa-lipsync` visemes.

## 5. Free or cheap reasoning fallback for hard maths
All figures below are [search], UNVERIFIED; check the live pages.

- **Sarvam v2** (when the key is present): `deepseekv4-pro`, `kimi-k3` and `glm5.3` on `/v2/chat/completions` [SDK]. One vendor, one key. Price not verified.
- **OpenRouter** (`https://openrouter.ai/api/v1/chat/completions`, OpenAI-compatible, `Authorization: Bearer`):
  - `:free` models are limited to **20 req/min and 50 req/day**, or **1,000 req/day after a lifetime purchase of ≥ $10** (UTC day). Exceeding the limit returns 429.
  - Candidates: `openai/gpt-oss-120b:free`, `openai/gpt-oss-20b:free`, `deepseek/deepseek-v4-flash:free`. Free models rotate and are throttled at peak hours. The quota is visible at `GET /api/v1/key`.
- **Groq** (`https://api.groq.com/openai/v1`, OpenAI-compatible):
  - Free plan, per organisation: `openai/gpt-oss-120b` is **30 RPM, 1,000 RPD, 8K TPM, 200K TPD**.
  - The Qwen model listings conflict (`qwen3-32b` at 60 RPM, 1K RPD, 6K TPM). Very fast, so it suits voice latency.
- **Gemini API free tier** (`https://generativelanguage.googleapis.com/v1beta/openai/` is OpenAI-compatible [memory]):
  - Third-party sources conflict: 20 RPD for the newest Flash models and about 500 RPD for Flash-Lite. Pro models are not free since April 2026. Limits apply per project and reset at midnight Pacific.
  - **Free-tier inputs may be used by Google to improve models**, which is a concern for minors' data under India's DPDP Act. Prefer the paid tier or other providers for student data.
- **Recommendation:**
  - Server-side router: Sarvam `sarvam-105b`, then `deepseekv4-pro` for "hard" questions when there is a key.
  - Without a key: Groq `openai/gpt-oss-120b`, then OpenRouter `openai/gpt-oss-120b:free`, then on-device `Qwen3-4B`/`Qwen3-1.7B`.
  - Cache answers per normalised question to save quota.

## 6. Rendering streamed LLM Markdown and LaTeX in React
- **Recommended: `streamdown@2.7.1` + `@streamdown/math@1.0.3`** (Apache-2.0, React 18/19).
  - Streamdown repairs incomplete Markdown mid-stream (via `remend`), hardens output (rehype-harden/sanitize), and memoises blocks.
  - `@streamdown/math` is `remark-math@6` + `rehype-katex@7` with `katex@^0.16.27`.
  ```tsx
  import { Streamdown } from "streamdown";
  import { createMathPlugin } from "@streamdown/math";
  import "katex/dist/katex.min.css";   // must come from the katex version streamdown resolves (0.16.x)
  import "streamdown/styles.css";
  const math = createMathPlugin({ singleDollarTextMath: true }); // default is false
  <Streamdown plugins={{ math }} isAnimating={streaming}>{text}</Streamdown>
  ```
- Alternative: `react-markdown@10.1.0` + `remark-math@6.0.0` + `rehype-katex@7.0.1` + `katex`. You must handle partial `$$` blocks yourself (for example render only completed blocks, or append a closing `$$` while streaming).
- `katex@0.19.1` is latest on npm, but pin **one** KaTeX version (avoid two copies from 0.16 and 0.19); the CSS version must match the JS.
- Gotchas:
  - remark-math does **not** parse `\(...\)` or `\[...\]`. Prompt the LLM to use `$...$` and `$$...$$`, or normalise with a regex before rendering.
  - With `singleDollarTextMath: true`, escape currency `$`. Rupee `₹` is safe.
  - Keep TTS text separate from display text. Ask the LLM for JSON or sectioned output: `speech` (plain spoken words in the target language, no LaTeX) and `steps_md` (Markdown + LaTeX).
  - Never send raw LaTeX to TTS.
- MathJax (`better-react-mathjax@3.0.3`, `rehype-mathjax@7.1.0`) covers more LaTeX but is slower and re-typesets the whole block. KaTeX is better for streaming. `mhchem` (chemistry `\ce{}`) is available as a KaTeX extension: `import "katex/contrib/mhchem"`, which is useful for NEET chemistry.

## Proposed hybrid wiring (summary)

| Stage | With `SARVAM_API_KEY` | Without (free) |
|---|---|---|
| STT | `saaras:v3`, `mode=codemix`, `/speech-to-text` (REST < 30 s) or `/speech-to-text/ws` via server proxy | Web Speech `SpeechRecognition` (Android Chrome), then Bhashini ASR (optional), then transformers.js Whisper (last resort) |
| LLM | `sarvam-105b` on `/v1/chat/completions`; hard maths on `/v2` `deepseekv4-pro` | Groq `openai/gpt-oss-120b`, then OpenRouter `:free`, then WebLLM `Qwen3-1.7B-q4f16_1-MLC` / `Qwen3-4B-q4f16_1-MLC` |
| Translate | `/translate` with `sarvam-translate:v1` | LLM itself or Bhashini NMT |
| TTS | `bulbul:v3`, speaker `priya` (or another female v3 voice), `mp3` @ 24 kHz, ≤ 2,500 chars per call (split by sentence) | `speechSynthesis` (system Indic voice), then Piper `hi_IN-priyamvada-medium` (Hindi) |
| Avatar | 2D SVG + Web Audio amplitude | same; `boundary` events when using `speechSynthesis` |
| Maths UI | Streamdown + @streamdown/math (KaTeX + mhchem) | same |

Keep every Sarvam, Groq, OpenRouter and Bhashini key on the server, and proxy all calls (including WebSockets) through the API.
