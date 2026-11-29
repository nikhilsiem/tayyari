# Voice-first conversational UX for a multilingual Indian exam/school voice tutor (as of Nov 2026)

Scope note: research was capped at about 15 tool calls. The sourced findings cover turn-taking parameters (OpenAI, LiveKit, Pipecat), latency targets, error and repair handling (Google), browser audio constraints, Indic STT for code-mixed speech (Sarvam, Deepgram), DPDP child-consent rules, and HCI work on low-literacy users in India plus Project Vaani. Items under "Inferences" are design recommendations drawn from the findings, or long-standing VUI practice; they are not separately sourced. Topics I could not source are listed under "Gaps".

## 1. Turn-taking: endpointing, semantic end-of-turn, barge-in, push-to-talk vs hands-free, latency

### Takeaway
The 2026 default stack is a VAD (Silero) followed by a small semantic or acoustic end-of-turn model, with an adaptive silence window of about 0.3 to 3 s rather than one fixed silence threshold. Hindi is covered by the LiveKit and Pipecat turn models, and Bengali and Marathi by Pipecat Smart Turn only. Tamil, Telugu and other languages fall back to VAD-only endpointing. Aim for about 800 ms voice-to-voice; human turn gaps are about 200 ms.

### Cited Findings
- **OpenAI Realtime API** offers two turn-detection modes: `server_vad` (silence-based) and `semantic_vad`. The documented sample `server_vad` config uses `threshold` 0.5 (range 0–1), `prefix_padding_ms` 300 and `silence_duration_ms` 500; the page does not state these as defaults. `server_vad` is the default mode for speech-to-speech sessions. — [OpenAI Realtime VAD guide](https://developers.openai.com/api/docs/guides/realtime-vad)
- **OpenAI `semantic_vad`** has an `eagerness` setting of `low`, `medium`, `high` or `auto` (`auto` equals `medium`). `low` gives the user more time to keep speaking; `high` cuts the turn as soon as possible. When the model judges an ending unlikely, it waits for a longer timeout. `interrupt_response` and `create_response` (barge-in and auto-reply) are shown as `true` in the sample. — [OpenAI Realtime VAD guide](https://developers.openai.com/api/docs/guides/realtime-vad)
- **LiveKit Agents turn-detection modes:** the turn detector model (recommended and default; uses meaning plus acoustics on top of VAD), realtime-model built-in detection, `"vad"` only (for minimal latency or languages the detector doesn't cover), `"stt"` endpointing (e.g. AssemblyAI, Deepgram Flux), and `"manual"` for push-to-talk. — [LiveKit turns docs](https://docs.livekit.io/agents/build/turns/)
- **LiveKit endpointing defaults:** with the multimodal turn detector, `min_delay` 0.3 s and `max_delay` 2.5 s; without it, 0.5 s and 3.0 s. If no prediction arrives within about 1 s, the turn is committed. Dynamic endpointing (Python) adapts the delay inside that range from the user's pause statistics. — [LiveKit turn detector](https://docs.livekit.io/agents/build/turns/turn-detector/); [LiveKit turns](https://docs.livekit.io/agents/build/turns/)
- **LiveKit turn detector languages (v1 / v1-mini multimodal):** 14 languages. The only Indian language is Hindi; Bengali, Tamil and Telugu are not listed. v1-mini uses about 310–340 MB of RAM per copy. The older text detector is 396 MB and takes about 50–160 ms per turn. Each language has a calibrated `unlikely_threshold`. — [LiveKit turn detector](https://docs.livekit.io/agents/build/turns/turn-detector/)
- **LiveKit barge-in:** settings are `min_duration` (seconds of user speech) and `min_words` (STT only). Interruption mode is `"adaptive"` by default on LiveKit Cloud when STT is used; the other option is `"vad"`. A `false_interruption_timeout` (example 2.0 s) is followed by `resume_false_interruption`: "By default, the agent resumes speaking from where it left off after a false interruption." — [LiveKit turns](https://docs.livekit.io/agents/build/turns/)
- **Pipecat Smart Turn v3.2:** an 8M-parameter model (8 MB int8 on CPU, 32 MB fp32 on GPU) that runs in about 10 ms on some CPUs, under 100 ms on most cloud instances, and about 65 ms on a Pipecat Cloud instance. It takes up to 8 s of 16 kHz mono audio and supports 23 languages, including **Hindi, Bengali and Marathi** (no Tamil, Telugu, Kannada, Malayalam or Gujarati). Silero VAD runs continuously and Smart Turn runs only after silence is detected; if the user resumes speaking, it re-runs on the whole turn. — [smart-turn README](https://raw.githubusercontent.com/pipecat-ai/smart-turn/main/README.md)
- The Daily v3 launch post reports test-set accuracy of Marathi 87.60 and Bengali 84.10, at the low end of its table. — [Daily: Smart Turn v3](https://www.daily.co/blog/announcing-smart-turn-v3-with-cpu-inference-in-just-12ms/) (figures as relayed by search summary; not verified on page)
- A community "Smart Turn Hinglish" fine-tune for code-switched Hindi-English hesitation detection exists (unofficial). — [Hugging Face: smart-turn-hinglish](https://huggingface.co/abhishek-040010/smart-turn-hinglish)
- **Latency:** the human median turn gap is about 200 ms across 10 languages (Stivers et al., PNAS 2009, as cited by practitioners). The "<800 ms voice-to-voice" target is an industry convention, not a research finding. Vendors estimate conventional STT→LLM→TTS pipelines at 1,000–1,500 ms per turn. — [Picovoice voice UX guide](https://picovoice.ai/guide/voice-agents/voice-ux-latency-turn-taking/); [Deepgram on latency](https://deepgram.com/learn/voice-ai-latency-why-pauses-read-as-hesitation); [Twig 800 ms rule](https://www.twig.so/blog/voice-ai-agents-latency-budget-800ms) (vendor blogs)

### Inferences
- **Students think aloud mid-answer** (e.g. "toh velocity… umm… 20 meter per second hoga"). For answer turns, use low eagerness or a longer `max_delay` (2.5–3 s). For short command turns ("repeat", "next"), use a short window (0.3–0.5 s). Switch the endpointing profile by dialogue state: answering a question needs a long window, navigation a short one.
- **Language routing for turn detection:** Hindi and Hinglish users can use the LiveKit detector or Smart Turn. Bengali and Marathi users need Smart Turn. Tamil, Telugu, Kannada, Malayalam and Gujarati users need VAD-only with a longer silence window (about 700–1000 ms), and a "tap when done" affordance helps.
- **Push-to-talk by default in noisy shared homes**, with hands-free as an opt-in. LiveKit's `"manual"` mode supports this directly. Hold-to-talk avoids VAD false triggers from a TV or siblings and gives the student an explicit end-of-turn.
- **Barge-in:** require a minimum duration and/or about 2 words before stopping TTS, so coughs and background speech don't cut the tutor off. Use resume-after-false-interruption. On phone speakers without good echo cancellation, consider disabling barge-in during TTS and offering a tap-to-interrupt button.
- **Mask latency:** start TTS streaming on the first sentence, show the formula on screen immediately, and use short acknowledgements ("Achha, dekhte hain…") only if they don't add delay.

### Gaps
- No documented specifics found in this pass for ChatGPT Advanced Voice, Gemini Live, Alexa or Google Assistant turn-taking internals, or for Vapi and Retell parameter defaults (not fetched).
- No public accuracy figures for Hindi end-of-turn on the LiveKit detector.

## 2. Noise, echo cancellation, VAD, confidence, repair, typed fallback

### Takeaway
Browser audio processing on Android is inconsistent, so test on target devices. Use Google's error-escalation pattern: a quick reprompt, then a reprompt with examples or options, then a graceful exit to another modality, with no more than about 3 errors in a row. A visible editable transcript and a keyboard fallback are mandatory for a tutor.

### Cited Findings
- In Chrome, enabling `echoCancellation` turns off hardware noise suppression for the stream's duration. If AEC isn't requested, hardware NS is left alone. The setting is system-wide for that mic. — [Chrome: disabling hardware noise suppression](https://developer.chrome.com/blog/disabling-hardware-noise-suppression/)
- Constraint support is unstable across Android Chrome versions. A Pixel 7 accepted `echoCancellation: {exact:false}` on Chrome 124 but threw `OverconstrainedError` on Chrome 126. A developer on a Samsung tablet and a Pixel 7 found that setting `noiseSuppression` and `autoGainControl` to false made no audible difference. — [discuss-webrtc thread](https://groups.google.com/g/discuss-webrtc/c/wTUknxGXRyY)
- Firefox Android 122+ on a Pixel 4a produced background noise in getUserMedia captures unless one of the three constraints was enabled. — [Mozilla bug 1882846](https://bugzilla.mozilla.org/show_bug.cgi?id=1882846)
- **Google conversation design error handling** (older but still-valid guidance; the platform was deprecated on 13 June 2023):
  - *No-match 1:* a rapid reprompt with a brief apology; don't dwell on it.
  - *No-match 2:* escalate detail with options, examples ("especially effective") or a best guess, without repeating the same prompt.
  - *No-input 1:* assume the user didn't hear and rephrase. Don't say "I didn't hear you".
  - Exit gracefully after 2 attempts, with no more than 3 consecutive errors, and point the user to another way to finish the task. Track error count and type.
  - — [Google Conversation Design: Errors](https://developers.google.com/assistant/conversation-design/errors)
- OpenAI server VAD `threshold` (0–1) trades sensitivity against false triggers. A higher threshold suits noisy rooms. — [OpenAI Realtime VAD guide](https://developers.openai.com/api/docs/guides/realtime-vad)

### Inferences
- **Request** `{echoCancellation:true, noiseSuppression:true, autoGainControl:true}` as ideal, not exact, so the request never throws. Feature-detect with `getSettings()`, and log which constraints actually applied per device model. Headphone users can skip barge-in protections.
- **Empty or very short transcripts:** if a VAD speech segment is under about 300 ms or STT returns nothing, treat it as noise. Don't respond, or show a subtle "didn't catch that, tap mic" hint rather than a spoken error.
- **Low-confidence answers to a tutor question:** show the transcript ("You said: *v = u + at*. Correct?") and let the student edit it by keyboard before grading. Never mark an answer wrong on the basis of a misrecognition. Grade only confirmed text, and when the key quantity is ambiguous, ask "Did you mean 20 or 12?"
- **After 2 failed recognitions:** switch to a typed or multiple-choice input ("Type your answer, or tap one of these"). This mirrors Google's "other ways to complete the task".

### Gaps
- No measured WER impact of browser AEC/NS on Indic STT was found. Deepgram/Sarvam confidence-score semantics and recommended thresholds were not fetched.

## 3. Accents and code-mixing: language ID, script choice, keyterm boosting, numbers and formulas

### Takeaway
Use Indic-native STT with a code-mix output mode: English words in Latin script, Hindi words in Devanagari. Auto-detect language per utterance and reply in the language the student used. Boost subject keyterms (Sarvam allows up to 50; Deepgram supports multilingual keyterms with `language=multi`).

### Cited Findings
- **Sarvam `saaras:v4`** (current default; `saarika:v2.5` is deprecated) has the output modes below, shown for the same Hindi utterance (the example is a spoken phone number):

  | Mode | Output |
  |---|---|
  | `transcribe` | "मेरा फोन नंबर है 9840950950" |
  | `translate` | "My phone number is 9840950950" |
  | `verbatim` | "…नौ आठ चार zero…" (digits as spoken words) |
  | `translit` | "mera phone number hai 9840950950" |
  | `codemix` | "मेरा phone number है 9840950950" |

  `keyterms` work only on saaras:v4, with up to **50 terms of 64 characters each**. — [Sarvam: select output mode](https://docs.sarvam.ai/api/api-guides-tutorials/speech-to-text/how-to/select-output-mode.md)
- Sarvam: when the language code is omitted or set to `unknown`, the model auto-detects the language and returns a `language_probability` confidence. It handles switches mid-sentence. Some Sarvam pages say v3, others v4, so confirm the current model. — [Sarvam STT models](https://docs.sarvam.ai/api/getting-started/models/saaras.md); [Sarvam building for India](https://docs.sarvam.ai/api-reference-docs/building-for-india.md)
- **Deepgram Nova-3 Multilingual** covers English, Spanish, French, German, Hindi, Italian, Japanese, Dutch, Russian and Portuguese. Keyterm Prompting was extended to multilingual (`model=nova-3&language=multi`) in the Nov 2025 changelog. Deepgram has a Hinglish guide that combines code-switching with keyterm boosting. Stated keyterm limits conflict: one source says about 500 tokens (about 100 words); verify. — [Deepgram changelog](https://developers.deepgram.com/changelog/speech-to-text-changelog); [Deepgram Hinglish](https://deepgram.com/learn/hinglish-voice-ai-speech-recognition); [Deepgram keyterm docs](https://developers.deepgram.com/docs/keyterm)
- Pipecat has STT integrations for Sarvam and Gnani (Indic STT/TTS). — [Pipecat Sarvam STT](https://docs.pipecat.ai/server/services/stt/sarvam); [pipecat-gnani](https://pypi.org/project/pipecat-gnani/)
- **Project Vaani** (IISc/ARTPARK, funded by Google, under Bhashini) released about 31,000 hours of spontaneous speech from 165 districts and 109 languages/dialects, with about 2,000+ hours transcribed and about 156–158K speakers. It is on Hugging Face under CC BY 4.0. It is useful for accent and dialect evaluation sets. — [Vaani site](https://vaani.iisc.ac.in/); [arXiv 2603.28714](https://arxiv.org/abs/2603.28714); [Google India blog](https://blog.google/intl/en-in/company-news/new-milestones-in-our-journey-to-build-inclusive-and-helpful-ai-for-india/)

### Inferences
- **Script choice:**
  - Display transcripts in `codemix` style (Devanagari plus English terms in Latin) for Hindi-medium users.
  - Offer `translit` (all Latin) for Hinglish users who type in Roman script; many urban students do. Make this a user setting with Latin script as the default for Hinglish chat-style users.
  - Keep technical terms (velocity, mole, derivative) in English in both text and speech. JEE/NEET material and coaching speech use the English terms.
- **Keyterm list per session:** load the current chapter's terms (e.g. "Bernoulli", "enthalpy", "mitochondria", "sin theta"), up to the provider limit (50 on Sarvam). Rotate the list per topic.
- **TTS input:**
  - Normalise formulas before TTS (e.g. "v = u + at" → "v equals u plus a t"; "x²" → "x squared"; Hindi frame: "v barabar u plus a t").
  - Never send raw LaTeX to TTS. Keep LaTeX for on-screen rendering.
  - Use Sarvam `verbatim`-style awareness: students may say digits as words ("nau", "zero"), so normalise both forms before answer checking.
- **Language of reply:** reply in the detected language of the student's last turn. Use `language_probability` to avoid flip-flopping: switch only after confident detection or an explicit request.

### Gaps
- No sourced guidance found on Indic TTS pronunciation of English technical terms, or on SSML or lexicon support in Indic TTS (Sarvam Bulbul, AI4Bharat IndicF5, Bhashini). AI4Bharat IndicVoices and Bhashini API specifics were not fetched.

## 4. Education-specific voice UX

### Takeaway
I found no sourced voice-tutor-specific guidance in this pass. The recommendations below are inferences from the error-handling and turn-taking findings above, plus established tutoring practice.

### Cited Findings
- Google's error guidance applies directly to a tutor:
  - If information isn't required, move on without penalising the user.
  - If the user may be stuck, offer options.
  - At the second failure, examples work best.
  - — [Google Conversation Design: Errors](https://developers.google.com/assistant/conversation-design/errors)

### Inferences
- **Turn length:**
  - Keep spoken turns to about 1–3 sentences (roughly 10–20 s).
  - Put the formula or diagram on screen while speaking, and end each explanation chunk with one check question ("Toh agar a zero ho, v kya hoga?").
- **Commands to support at any time:** "repeat", "slower", "Hindi mein bolo" or "English please", "skip", "hint". Back them with on-screen buttons and a 0.75×/1×/1.25× speed control. Use short endpointing for these commands.
- **"I don't know" / "pata nahi":**
  - Treat it as a valid turn, not an error. Give a hint scaffold (smaller sub-question), then a worked step. Never repeat the same question verbatim.
- **Wrong answers:**
  - First confirm the transcript (misrecognition guard).
  - Then name what was right, ask a targeted Socratic question about the misconception, and reveal the solution after about 2 tries.
- **Captions:** always show live captions and a scrollable transcript (accessibility, noisy rooms, and reviewing formulas later).
- **Minors, off-topic and unsafe requests:**
  - Redirect gently back to study.
  - Handle self-harm and exam-stress disclosures with a supportive script and Indian helpline info (e.g. Tele-MANAS 14416; verify the number before shipping).
  - Don't store raw audio by default (see section 5).

### Gaps
- I found no peer-reviewed studies in this pass on voice-only maths or science tutoring efficacy, or on optimal spoken-explanation length. Khanmigo and Duolingo voice-feature design notes were not fetched.

## 5. India context: low-end Android, data, shared homes, DPDP for minors, offline

### Takeaway
DPDP treats anyone under 18 as a child. Under Rule 10, processing their data requires verifiable parental consent, with full compliance due by about 13 May 2027. There are limited exemptions for educational institutions. On device, the turn-taking models are small enough for CPU (Smart Turn is 8 MB), while full STT and TTS generally stay server-side.

### Cited Findings
- **DPDP Rules 2025 (notified Nov 2025):**
  - Rule 10 requires verifiable parental consent for processing children's data (under 18), with age and identity verification via authorised entities or a digital locker.
  - DSCI lists the compliance date as 13 May 2027 (18 months from publication).
  - — [DSCI insight brief](https://www.dsci.in/files/content/knowledge-centre/2025/Insight-Brief-on-DPDP-Rules.pdf); [LiveLaw on notification](https://www.livelaw.in/amp/top-stories/digital-personal-data-protection-rules-2025-notified-309928)
- **Exemptions:**
  - Educational institutions get a limited exemption (Schedule 4 per commentary) to track or behaviourally monitor children without consent, only for educational purposes and child safety.
  - If a B2B ed-tech acts solely as processor for a school, the consent obligation sits with the school as data fiduciary.
  - Commentaries disagree on the numbering; check the Gazette text.
  - — [Chambers](https://chambers.com/articles/schools-coaching-centres-platforms-processing-children-s-data-are-you-compliant); [LiveLaw ed-tech analysis](https://www.livelaw.in/articles/dpdp-child-data-rules-demand-edtech-platforms-555317)
- **The DPDP Act s.9** also bars tracking, behavioural monitoring and targeted advertising directed at children (Rule 12 context). — [dpdpa.com Rule 12](https://dpdpa.com/dpdparules/rule12.html)
- **On-device sizes:**
  - Smart Turn v3 is 8 MB int8 and runs on CPU. — [smart-turn README](https://raw.githubusercontent.com/pipecat-ai/smart-turn/main/README.md)
  - The LiveKit v1-mini turn detector needs about 310–340 MB of RAM, which is too heavy for low-end phones; it is server-side. — [LiveKit turn detector](https://docs.livekit.io/agents/build/turns/turn-detector/)

### Inferences
- **A direct-to-consumer app for JEE/NEET aspirants (mostly 16–18) is in scope for verifiable parental consent.** Design onboarding with a parent-consent step:
  - Default to no audio retention: transcribe, then discard the audio.
  - Use no voice biometrics.
  - Show an on-screen privacy notice in the student's language.
- **Low bandwidth:**
  - Stream Opus audio at about 16–24 kbps.
  - Run VAD on device so silence is never uploaded (this saves data on prepaid plans).
  - Cache TTS for fixed prompts and commands.
  - When the connection drops, degrade to text chat or downloaded practice sets rather than failing.
- **Shared and noisy homes:**
  - Use push-to-talk, a whisper-tolerant AGC, a headphone recommendation, and a "someone else is talking" tolerance (ignore short segments).
  - A visible mic state is essential.

### Gaps
- No data fetched on device RAM or market share of Android phones used by Indian students, or on mobile data prices in 2026.
- No on-device Indic STT benchmarks (e.g. Whisper or IndicConformer on 3–4 GB RAM phones).

## 6. Research on voice for low-literacy / first-generation users in India

### Takeaway
Older ICTD and CHI work consistently finds that free-form speech input did not beat keypad or structured input for low-literate Indian users. Text-only UIs fail for first-time low-literacy users. Combining voice with visuals and buttons is the robust pattern.

### Cited Findings
- **Patel et al., CHI 2009** (Avaaj Otalo, farmers in Gujarat):
  - Speech versus touchtone input showed no significant difference in task performance, and users preferred touchtone.
  - In the pilot, about 70% of calls in the first month used touchtone.
  - — [Patel et al. CHI 2009](https://hci.stanford.edu/publications/2009/chi2009_patel.pdf)
- **Avaaj Otalo field study (2010):** users learned the navigation readily and preferred numeric input over speech. — [Patel et al. 2010](https://collablab.northwestern.edu/CollabolabDistro/nucmc/PatelEtAl-AvaajOtalo-VoiceForumForSmallFarmers-2010.pdf)
- **Medhi et al., ToCHI (MSR India):** 58 non-literate and semi-literate subjects in Bangalore compared USSD text, spoken dialogue and a graphical UI. Textual interfaces were unusable by first-time low-literacy users. — [Medhi et al. ToCHI](https://www.microsoft.com/en-us/research/wp-content/uploads/2016/02/ToCHI2711_Medhi.pdf)
- **VideoKheti (CHI 2013):** a speech, graphics and touch system for low-literate farmers; speech had mixed results. — [VideoKheti](https://www.academia.edu/77693713/VideoKheti)
- **Prabodhini (HCINLP 2025):** tested a GPT-4 voice-first system with 15 low-income participants in South India. I could not retrieve its findings. — [ACL Anthology](https://preview.aclanthology.org/ingest-emnlp/2025.hcinlp-1.6.pdf)
- These findings were relayed via search summary; the full texts were not re-read in this pass.

### Inferences
- Pair every voice action with a large tappable button and icons. Offer a numbered or multiple-choice answer mode for maths (e.g. "say or tap 1, 2, 3, 4").
- Note the caveat: the farmer studies used 2009–2013-era ASR. Modern Indic ASR may change speech-vs-keypad results, but the multimodal-fallback lesson still holds.

### Gaps
- Not retrieved: CGNet Swara findings, Google Next Billion Users voice research, and Bhashini usage studies. No studies found specifically on first-generation learners using voice tutors.
