# Indian-language speech + LLM stack for an AI-app-builder voice tutor (as of 29 Nov 2026)

Scope: STT, female TTS, and LLM for English (Indian accent), Hindi/Hinglish, Bengali, Tamil, Telugu, Marathi, Kannada. Also what Lovable, Bolt.new, Replit Agent and v0 can wire up. All prices were seen on 29 Nov 2026 unless stated otherwise. "Vendor claim" means the vendor published the figure itself and I found no independent replication.

Note on model names: several builder and vendor pages name models released after my training data, for example "GPT-6 Astra", "Gemini 4 Hydrogen", "Gemini 3.5 Transcribe", "GPT-Live 1.1", "Saaras v4" and "Bulbul v4 Flash". I report them exactly as the fetched pages show them. I could not check them against a second source.

## 1. Browser Web Speech API (SpeechRecognition / speechSynthesis) for Indian locales

### Takeaway
Web Speech is free and needs no backend. It is a weak base for a tutor in 7 Indian languages. Recognition is mainly Chromium-only and usually cloud-based. Which locales work, and what TTS voices exist, depends on the browser and OS. I found no authoritative per-locale support matrix. Use it only as a fallback or demo path, and run a live test on target phones.

### Cited Findings
- Where recognition happens depends on the browser: audio may go to a server or be processed on the device. Server-based recognition "won't work offline". Setting `recognition.processLocally = true` forces on-device processing, which needs a one-time language-pack download per language. `SpeechRecognition.available({langs, processLocally})` and `install()` check for and download packs. Calling `start()` without the pack fires `service-not-allowed`. — [MDN: Using the Web Speech API](https://developer.mozilla.org/en-US/docs/Web/API/Web_Speech_API/Using_the_Web_Speech_API)
- `continuous`, `interimResults` and `maxAlternatives` are standard options. Some browsers still need the `webkitSpeechRecognition` prefix. — [MDN](https://developer.mozilla.org/en-US/docs/Web/API/Web_Speech_API/Using_the_Web_Speech_API)
- speechSynthesis voices come from the OS or browser. Chrome fills `getVoices()` only after the `voiceschanged` event. — [MDN](https://developer.mozilla.org/en-US/docs/Web/API/Web_Speech_API/Using_the_Web_Speech_API)
- caniuse lists Chrome as "partial support". Firefox has an implementation only behind a flag, and caniuse lists Firefox for Android as unsupported. — [caniuse speech-recognition](https://caniuse.com/speech-recognition); [W3C TAG review #1038](https://tag-github-bot.w3.org/gh/w3ctag/design-reviews/1038)
- Chrome and Edge are adding an on-device mode (the `processLocally` attribute in the spec). — [Blink Intent to Ship: On-device Web Speech API](https://groups.google.com/a/chromium.org/g/blink-dev/c/VNOok2dbmHM)
- A third-party guide says Safari supports the API from 14.1 on macOS and 14.5 on iOS. — [TestMu guide](https://www.testmuai.com/learning-hub/speech-recognition-api-browser-support/) (secondary source)

### Inferences
- On Chrome (desktop and Android), `lang='hi-IN'` and similar codes are usually sent to Google's server recogniser. Indian locales are commonly reported to work there, but I could not source a current per-locale list. This needs a device test.
- On iOS, every browser uses WebKit, and Safari recognition goes through Apple's Siri/dictation stack. Indian-locale coverage beyond hi-IN and en-IN is uncertain.
- Firefox should be treated as unsupported for recognition.
- For Hinglish, the browser recogniser applies a single `lang`. It will probably write English words in Devanagari with hi-IN, or drop Hindi words with en-IN. It has nothing like Sarvam's `codemix` mode.
- speechSynthesis quality and availability vary by device: Android uses Google TTS voices that the user may need to download, and iOS uses Apple voices. A female voice cannot be guaranteed in all 7 languages, so it is not suitable for "natural female TTS".

### Gaps
- I found no official 2026 table of which of hi-IN, bn-IN, ta-IN, te-IN, mr-IN, kn-IN and en-IN work in Chrome Android, Chrome desktop or Safari iOS, either online or on-device.
- I found no sourced data on continuous-mode time limits (Chrome is anecdotally known to end sessions after a pause or about a minute; unverified) or on code-mixing behaviour.

## 2. Indian and global speech APIs: languages, streaming, price, free tier

### Takeaway
Sarvam AI is the strongest single-vendor fit. It covers all 7 languages for STT (Saaras v4) with WebSocket streaming and a dedicated `codemix` mode, and all 7 for female TTS (Bulbul v3 / v4 Flash). It is cheap in INR and gives ₹100 free credit. Google (Chirp 3), Azure and ElevenLabs are credible alternatives, but their Indian-language coverage varies by language and feature. Gnani and Bhashini cover the languages but are harder to use from a builder, with no public pricing or unclear terms.

### Cited Findings

**Sarvam AI**
- STT model `saaras:v4` (default; v3 is legacy) supports Indian and global English plus 22 Indic languages. Codes include en-IN, hi-IN, bn-IN, kn-IN, mr-IN, ta-IN and te-IN, and `unknown` auto-detects. — [Sarvam STT API reference](https://docs.sarvam.ai/api-reference-docs/speech-to-text/transcribe)
- Modes: `transcribe`, `translate` (Indic speech to English), `verbatim`, `translit` (romanised) and `codemix` ("English words in English, Indic words in native script"). Other features: word timestamps and up to 50 keyterms (v4). The REST API is meant for audio under 30 s. It accepts WebM/Opus and many other formats, and works best at 16 kHz. — [Sarvam STT API reference](https://docs.sarvam.ai/api-reference-docs/speech-to-text/transcribe)
- Saaras v4 was announced on 25 Sep 2026. It offers WebSocket streaming with partial results, and the vendor claims time to first token under 150 ms. Batch handles files up to 2 h with diarization. The vendor claims state-of-the-art results on all 22 Indian languages (Vistaar) and the lowest average WER on 7 English sets, including Svarah (Indian-accented English). Per-language numbers appear only in charts. The only WER figure in the text is 16.03% on IndicContextEval L5. Language-ID error: 5.22% across 22 languages (vendor claim). — [Sarvam blog: Introducing Saaras v4](https://www.sarvam.ai/blogs/introducing-saaras-v4)
- Saaras v3 scored 19.31% WER on IndicVoices (10 languages), and Sarvam says it outperforms GPT-4o Transcribe, Gemini 3 Pro, Deepgram Nova 3 and ElevenLabs Scribe v2 (vendor claim). — [Sarvam Saaras model docs](https://docs.sarvam.ai/api-reference-docs/getting-started/models/saaras); [Sarvam ASR blog](https://www.sarvam.ai/blogs/asr)
- TTS: Bulbul v3 and Bulbul v4 Flash support 11 languages: Hindi, English (Indian), Bengali, Gujarati, Kannada, Marathi, Punjabi, Tamil, Telugu, Malayalam and Odia. v4 Flash has dedicated personas for 9 of them. Speakers include Ritu, Priya and Simran (v3), and persona IDs look like `simran_en_customer` and `ishita_hi_devotional` (v4). Streaming works over HTTP (≤3,500 chars) or WebSocket (≤2,500 chars per message) at up to 24 kHz. REST allows ≤2,500 chars at up to 48 kHz. Opus output needs an 8/16/24/48 kHz sample rate. — [Sarvam Bulbul model docs](https://docs.sarvam.ai/api-reference-docs/getting-started/models/bulbul)
- Sarvam docs claim streaming TTS latency under 250 ms (vendor claim). The AWS Marketplace listing claims 22 languages, which conflicts with the 11 in the docs. — search summary of [docs.sarvam.ai Bulbul](https://docs.sarvam.ai/api/getting-started/models/bulbul) and [AWS Marketplace](https://aws.amazon.com/marketplace/pp/prodview-rym4a2zcbdnns)
- Prices are in INR and are not dated on the page. Tiers are Pay-as-you-go / Pro / Growth / Business:
  - STT real-time or batch: ₹0.49 / 0.45 / 0.41 / 0.38 per minute.
  - Bulbul v3: ₹3.00 / 2.85 / 2.70 / 2.60 per 1,000 characters.
  - Bulbul v4 Flash: ₹2.00 / 1.85 / 1.70 / 1.60 per 1,000 characters.
  - LLM "Sarvam 105B" (introductory pricing): ₹10 input / ₹25 output per 1M tokens.
  - New users get ₹100 of free credit that does not expire. — [Sarvam API pricing](https://www.sarvam.ai/api-pricing)

**Google Cloud**
- Chirp 3 STT (v2 API) supports StreamingRecognize. Indian languages listed include bn-IN, kn-IN, ml-IN, mr-IN, ta-IN and te-IN, several marked Preview. hi-IN appears in the diarization list, which is limited to Recognize/BatchRecognize. — [Chirp 3 transcription docs](https://docs.cloud.google.com/speech-to-text/docs/models/chirp-3)
- Chirp 3 HD TTS lists hi-IN, bn-IN, ta-IN, te-IN, kn-IN, ml-IN and ur-IN, with streaming synthesis. I did not find mr-IN in what I saw. — [Chirp 3 HD voices](https://docs.cloud.google.com/text-to-speech/docs/chirp3-hd)
- The independent-ish Vistaar paper (AI4Bharat, Interspeech 2023, so older) reported IndicWhisper beating Google STT (pre-Chirp) on 57 of 59 benchmarks. — [Vistaar paper](https://arxiv.org/abs/2305.15386)

**Microsoft Azure**
- Female neural voices: hi-IN Swara (with styles) and the newer Ananya and Kavya; bn-IN Tanishaa; ta-IN Pallavi; te-IN Shruti; mr-IN Aarohi; kn-IN Sapna; en-IN Neerja. Several of these date from the 2020–2024 announcements. — [Azure GA of new Indian voices (2024)](https://techcommunity.microsoft.com/blog/azure-ai-foundry-blog/announcing-ga-of-new-indian-voices/4247044); [Azure 2020 51-voice update](https://techcommunity.microsoft.com/t5/azure-ai/azure-neural-text-to-speech-updates-51-new-voices-added-to-the/ba-p/1988418); [Azure language support](https://docs.azure.cn/ko-kr/ai-services/speech-service/language-support)

**OpenAI**
- On 7 May 2026 OpenAI launched GPT-Realtime-2, GPT-Realtime-Translate and GPT-Realtime-Whisper.
  - Realtime-Whisper costs $0.017/min and Realtime-Translate $0.034/min.
  - Realtime-2 is token-priced; one report gives $32 per 1M audio-input tokens and $64 per 1M audio-output tokens. Sources conflict, so check the OpenAI pricing page.
  - Translate accepts 70+ input languages, including Hindi, and outputs 13. OpenAI says it had 12.5% lower WER on Hindi, Tamil and Telugu than other models it tested (vendor claim, echoed by partner BolnaAI). — [The Next Web, 8 May 2026](https://thenextweb.com/news/openai-gpt-realtime-2-voice-models); [OpenAI: advancing voice intelligence](https://openai.com/id-ID/index/advancing-voice-intelligence-with-new-models-in-the-api/); [gpt-realtime-translate model page](https://developers.openai.com/api/docs/models/gpt-realtime-translate)

**ElevenLabs**
- Scribe v2 Realtime: ElevenLabs claims 90+ languages and about 150 ms latency, priced at $0.39/hour list or $0.28/hour on annual Business plans. Accuracy claims use FLEURS (vendor). Competitor Soniox claims 1.25% vs 3.16% WER against Scribe v2 RT (competitor claim, English). Realtime has no diarization. — [ElevenLabs Realtime STT](https://elevenlabs.io/realtime-speech-to-text); [Soniox comparison](https://soniox.com/compare-stt/soniox-vs-elevenlabs); [Activepieces summary](https://www.activepieces.com/blog/elevenlabs-realtime-scribe-v2-pricing-and-features.md)
- Hindi is confirmed in ElevenLabs' language list. Tamil and Bengali were not confirmed in the snippets I saw. — [ElevenLabs Hindi realtime STT page](https://elevenlabs.io/hi/realtime-speech-to-text)

**Gnani (Vachana / Prisma)**
- Vachana is an STT+TTS product for 10 Indian languages plus Hinglish code-mix and Latin-script variants. It offers REST, streaming and WebSocket modes with a single `GNANI_API_KEY`, and has LiveKit and Pipecat plugins. No public rate card was found. — [Gnani Vachana on Hugging Face](https://huggingface.co/gnani-ai/vachana); [Gnani docs](https://docs.gnani.ai/api/introduction/introduction.md); [LiveKit Gnani plugin](https://docs.livekit.io/agents/integrations/stt/gnani/)

**Bhashini / AI4Bharat**
- ULCA is a registry and routing layer that points to inference endpoints hosted by contributors; it does not host models. Using it needs a ULCA user ID and API key. — [ULCA GitHub](https://github.com/bhashini-dibd/ulca); [Bhashini API gitbook](https://bhashini.gitbook.io/bhashini-apis/); [UBhashini SDK](https://uralstech.github.io/UBhashini/DocSource/QuickStart.html)
- Third-party pages describe the APIs as free after registration at bhashini.gov.in and covering 22 languages. This is unconfirmed by any official terms page. — [theaifest summary](https://theaifest.pages.dev/tools/bhashini/) (secondary source)

### Inferences
- Sarvam is the only vendor I confirmed with all 7 languages, Hinglish code-mix STT, streaming STT and TTS, female voices, INR pricing and a free tier. At list price, a 10-minute tutoring turn mix (about 5 min STT plus 3,000 chars TTS) costs roughly ₹2.5 + ₹6–9, about ₹9–12. That is my own arithmetic from the price page.
- Azure is the most proven option for female voices in all 7 languages, but it is not built into any builder and needs an Azure key and region.
- Google Chirp 3 STT has gaps or Preview status for some languages, and I did not confirm mr-IN for Chirp 3 HD TTS.
- Deepgram: I did not research it this round. Sarvam lists Deepgram Nova 3 as weaker on Indic (vendor claim).

### Gaps
- No independent 2026 benchmark comparing Saaras v4, gpt-4o-transcribe/Realtime-Whisper, Chirp 3, Scribe v2 and Gnani on IndicVoices or Vistaar. All recent numbers are vendor claims.
- Prices for Google, Azure, Deepgram and ElevenLabs TTS were not fetched. Sarvam's free credit was verified, but other free tiers were not.
- Bhashini's official access terms and rate limits were not verified.
- I did not get a gender-labelled list of Sarvam voices (see the Voices page in the docs).

## 3. Realtime speech-to-speech options for Indian languages

### Takeaway
Gemini Live (via Lovable's built-in gateway or Firebase AI Logic), OpenAI Realtime and ElevenLabs Agents are the three realistic one-SDK options. Gemini Live has the best-documented Indian locale list. Its weak spots are Bengali, listed only as bn-BD, and Kannada, listed only for 3.x audio models. A pipeline of Sarvam STT, an LLM and Sarvam TTS gives the most control over Indian-language quality, but it means more code.

### Cited Findings
- Gemini Live API locales include en-IN/hi-IN as a bundle, ta-IN, te-IN, mr-IN and bn-BD (Bangladesh, not India). Kannada is in a separate list for 3.x audio-generating models. Google Cloud says the Live API supports 24 languages. — [Firebase AI Logic Live API limits & specs](https://firebase.google.com/docs/ai-logic/live-api/limits-and-specs); [Vertex Live API overview](https://docs.cloud.google.com/vertex-ai/generative-ai/docs/live-api)
- Google says Search Live runs on Gemini 3.1 Flash Live in Bengali, Kannada, Marathi, Tamil, Telugu and others (March 2026). This is a consumer product, and its coverage may differ from the API. — [Google India blog](https://blog.google/intl/en-in/products/explore-communicate/search-live-comes-to-more-indian-languages/)
- OpenAI Realtime-2 and Realtime-Translate: see section 2. — [The Next Web](https://thenextweb.com/news/openai-gpt-realtime-2-voice-models)
- ElevenLabs agents connect the browser directly using a short-lived token that the server requests with the API key. This is how Lovable's connector wires it up. — [Lovable ElevenLabs integration docs](https://docs.lovable.dev/integrations/eleven-labs)
- ElevenLabs Agents use Scribe v2 Realtime as their STT. — [ElevenLabs blog (Hindi)](https://elevenlabs.io/hi/blog/scribe-v2-realtime-in-elevenlabs-agents)
- Sarvam markets Bulbul for voice agents. I did not verify a turnkey browser voice-agent SDK from Sarvam. — [Sarvam Bulbul docs](https://docs.sarvam.ai/api-reference-docs/getting-started/models/bulbul)

### Inferences
- For a phone-browser prototype, a realtime model avoids building turn-taking yourself. Bengali (India) accent and Kannada quality need a hands-on test with Gemini Live.
- Speech-to-speech models choose their voices from a small preset set, so a natural Indian female voice in each language is not guaranteed. The STT, LLM, Bulbul pipeline does guarantee one.

### Gaps
- No Gemini Live per-minute price was found. OpenAI Realtime-2 prices conflict between sources.
- No independent quality evaluation of any realtime model in Bengali, Marathi or Kannada.

## 4. AI app builders: server functions, secrets, WebSockets, mic, built-in AI

### Takeaway
Lovable is the most turnkey. Its built-in AI gateway, with no key needed, covers chat LLMs, STT ("GPT Transcribe", "Gemini 3.5 Transcribe"), Gemini TTS and a live-voice model. It also has an official ElevenLabs connector and Supabase-style edge functions with secrets for adding Sarvam. Replit has managed AI integrations, including ElevenLabs, on paid plans, and runs a full server, so WebSockets are fine. Bolt has server functions and secrets but no documented WebSocket support. v0/Vercel serverless functions cannot host WebSockets, though Vercel AI Gateway has STT and streaming transcription.

### Cited Findings
- **Lovable AI (built-in connector):**
  - Chat defaults to "GPT-6 Astra", with Gemini and Claude also available.
  - TTS defaults to Gemini 3.1 Flash TTS Preview, with Gemini 2.5 Pro TTS and ElevenLabs also available.
  - STT defaults to "GPT Transcribe", with "Gemini 3.5 Transcribe" (85+ languages) as an alternative.
  - "GPT-Live 1.1" handles two-way live voice; the browser streams audio directly to the model after the server starts the call.
  - A `LOVABLE_API_KEY` is auto-managed, and calls go through a generated backend edge function. Custom providers can use an edge function with your own secret.
  - Free, Pro and Business workspaces get a 4-credit monthly AI grant. Live voice is billed per connected time with a 15 s minimum. Concurrent live calls are capped at 5 on Free and 20 on paid. The ElevenLabs provider needs admin enablement. — [Lovable AI docs](https://docs.lovable.dev/features/ai)
- **Lovable ElevenLabs connector:** covers TTS, batch and realtime STT, and voice agents. You use your own `sk_` key, stored as a project secret. Billing goes through ElevenLabs, and the connector does not route through Lovable's gateway. — [Lovable ElevenLabs docs](https://docs.lovable.dev/integrations/eleven-labs); [ElevenLabs blog](https://www.elevenlabs.io/blog/introducing-the-elevenlabs-lovable-integration)
- **Lovable secrets:** [Lovable secrets docs](https://docs.lovable.dev/features/secrets.md)
- **Replit AI Integrations:** managed access to OpenAI (including audio), Anthropic, Google and OpenRouter, billed at public API prices. Requires a paid plan (Core, Pro or Enterprise). Agent defaults to these integrations on paid plans. ElevenLabs is listed as a built-in with no setup needed. Third-party keys go in Secrets. Docs last updated July 2026. — [Replit AI Integrations docs](https://docs.replit.com/references/integrations/replit-ai-integrations)
- **Bolt.new / Bolt Cloud:** server functions (Bolt treats "server functions" and "edge functions" as the same thing) run on Bolt's servers, so secrets stay out of the browser. Secrets work only with server functions and need a database to exist first. No documentation of WebSocket support was found. — [Bolt server functions](https://support.bolt.new/cloud/database/server-functions); [Bolt secrets](https://support.bolt.new/cloud/database/secrets)
- **v0 / Vercel:** Vercel serverless functions cannot hold WebSocket connections, even with Fluid Compute. Timeouts are 300 s by default and 800 s at most. — [Ably on WebSockets on Vercel](https://ably.com/topic/ai-stack/websockets-on-vercel-why-serverless-functions-cant-host-them)
- Vercel AI Gateway has speech-to-text (beta) and streaming transcription via the AI SDK. It also has a realtime modality page and lists Scribe v2 / Scribe v2 Realtime. — [Vercel AI Gateway STT](https://vercel.com/docs/ai-gateway/modalities/speech-to-text); [Vercel changelog: streaming transcription](https://vercel.com/changelog/ai-gateway-now-supports-streaming-transcription); [Vercel realtime modality](https://vercel.com/docs/ai-gateway/modalities/realtime); [Scribe v2 RT on Vercel](https://vercel.com/ai-gateway/models/scribe-v2-realtime)

### Inferences
- Avoid backend WebSockets in all of these builders. Use a pattern where the browser connects straight to the vendor with a short-lived token: ElevenLabs agents, the Lovable live voice model, or the Gemini/OpenAI realtime ephemeral tokens. Or use simple request/response: MediaRecorder captures an audio clip, a server function sends it to Sarvam REST (<30 s clips), and Bulbul REST returns TTS. That works on every builder.
- Sarvam streaming STT/TTS over WebSocket would need either a browser-side connection, which exposes the key unless Sarvam issues ephemeral tokens (not verified), or a persistent server such as Replit.
- getUserMedia/MediaRecorder need HTTPS and a mic permission prompt. Builder previews often run in iframes, and whether a preview iframe grants `allow="microphone"` is not documented in anything I found. Expect to test on the deployed/published URL from the phone.

### Gaps
- No documentation found on mic permission inside the preview iframe for Lovable, Bolt, Replit or v0.
- No v0-specific docs on env vars or secrets were found. Vercel project environment variables are standard but were not fetched.
- Bolt's built-in AI integrations and their 2026 state were not verified.

## 5. Simplest one-prompt stack that works in a phone browser for the 7 languages

### Takeaway
The most realistic option is a request/response pipeline: hold-to-talk with MediaRecorder, then a server or edge function calls Sarvam Saaras v4 (`codemix` for Hinglish, explicit `language_code` per language), then an LLM, then Sarvam Bulbul TTS with a female speaker. It plays through an `<audio>` element. It needs one secret (`SARVAM_API_KEY`) and no WebSockets, and it runs on Lovable, Bolt, Replit and v0. On Lovable, the zero-key alternative is the built-in gateway (GPT Transcribe or Gemini Transcribe, a chat model, and Gemini TTS), but its Indian-language voice quality is unverified.

### Cited Findings
- Sarvam REST STT accepts WebM/Opus clips under 30 s and has codemix, translit and auto language-ID modes. — [Sarvam STT API](https://docs.sarvam.ai/api-reference-docs/speech-to-text/transcribe)
- Bulbul REST returns up to 2,500 chars per call in all 7 target languages. — [Sarvam Bulbul docs](https://docs.sarvam.ai/api-reference-docs/getting-started/models/bulbul)
- Sarvam gives ₹100 of free credit, and Sarvam 105B LLM costs ₹10 input / ₹25 output per 1M tokens. — [Sarvam pricing](https://www.sarvam.ai/api-pricing)
- The Lovable built-in gateway provides STT, TTS and chat without a provider key. — [Lovable AI docs](https://docs.lovable.dev/features/ai)
- Replit managed integrations provide OpenAI, Google and ElevenLabs without keys, on paid plans. — [Replit docs](https://docs.replit.com/references/integrations/replit-ai-integrations)

### Inferences
- LLM choice for science and maths explanations: Gemini, GPT or Claude through the builder's gateway are likely better reasoners than Sarvam 105B, but none of this was benchmarked here. Prompt the model to answer in the user's language and script, and to keep TTS-friendly output (no LaTeX, numbers in words). Sarvam 105B is an Indic-native option at very low INR cost.
- Fallback for a zero-cost demo: Web Speech recognition and speechSynthesis on Chrome Android. Expect uneven locale and voice coverage and poor Hinglish.

### Gaps
- No independent evaluation of LLM maths and science explanation quality in Bengali, Tamil, Telugu, Marathi or Kannada was researched.
- Whether Sarvam offers browser-safe ephemeral tokens for its WebSocket APIs was not verified.
