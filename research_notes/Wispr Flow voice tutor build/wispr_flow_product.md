# Wispr Flow (wisprflow.ai): product, Indian-language support, developer surface (as of 29 Nov 2026)

Source convention: "OFFICIAL" = wisprflow.ai, docs.wisprflow.ai (help center), api-docs.wisprflow.ai (API docs), or hackos.scaler.com. "THIRD-PARTY" = press, review sites, blogs. All pages fetched 29 Nov 2026 unless noted.

## 1. What Wispr Flow is and how it works (features)

### Takeaway
Flow is a cloud-processed, system-wide AI dictation app (Mac, Windows, iOS keyboard, Android floating bubble) that pastes cleaned-up text into whatever text field has the cursor. You hold a hotkey (push-to-talk) or toggle hands-free. Its AI cleanup removes fillers, applies self-corrections and fixes names. It also offers a personal dictionary, snippets, Styles, a Pro-only "Command Mode" for voice editing and voice search, a Notetaker for meetings, and an MCP server for meeting data.

### Cited Findings
- Platforms: Mac, Windows, iPhone and Android. OFFICIAL: [wisprflow.ai/developers](https://wisprflow.ai/developers). Release order: Mac/Windows first, iOS in 2025, Android in Feb 2026. THIRD-PARTY: [TechCrunch, 9 May 2026](https://techcrunch.com/2026/05/09/voice-ai-in-india-is-hard-wispr-flow-is-betting-on-it-anyway/); [TechCrunch Android launch, 23 Feb 2026](https://www.techcrunch.com/2026/02/23/wispr-flow-launches-an-android-app-for-ai-powered-dictation/)
- Default hotkeys. OFFICIAL: [Use Flow hands-free](https://docs.wisprflow.ai/articles/6391241694-use-flow-hands-free)
  - Mac: push-to-talk = Fn; hands-free = Fn+Space. Macs without Fn use Ctrl+Opt and Ctrl+Opt+Space.
  - Windows: push-to-talk = Ctrl+Win; hands-free = Ctrl+Win+Space.
  - Double-tapping the push-to-talk key within 0.5 s also starts hands-free mode.
  - Android has a "hands-free lock". iOS uses tap controls.
- Session limits. OFFICIAL: [same](https://docs.wisprflow.ai/articles/6391241694-use-flow-hands-free)
  - Desktop: warning at 19 min, stop at 20 min.
  - Android: capped at 5 min (warning at 3:59).
  - iOS keyboard: stops after 5 min.
- Text insertion. OFFICIAL: [Accuracy and known limitations](https://docs.wisprflow.ai/articles/4048537120-What-to-expect-from-Flow:-accuracy-and-known-limitations)
  - On Mac and Windows, Flow inserts text by pasting through the clipboard.
  - If insertion fails, "Paste Last Transcript" recovers the text.
  - Back-to-back dictations queue up.
- iOS runs as a custom keyboard. Android runs as a floating "Flow Bubble". There are separate help articles for reliable insertion in WhatsApp, Telegram and other messaging apps on Android, and for a Google Pay UPI conflict. OFFICIAL: [help center index](https://docs.wisprflow.ai/llms.txt)
- Auto-edits, described in the official API docs:
  - self-corrections (e.g. "6pm" becomes "7pm" when the speaker revises mid-sentence)
  - filler-word removal and tightening "while keeping the speaker's tone"
  - correction of misheard names using context
  - OFFICIAL: [API introduction](https://api-docs.wisprflow.ai/introduction.md)
- The help center has articles titled "Smart Formatting & Backtrack" and "Auto Cleanup: control how much Flow edits your dictation (beta)". The second implies the amount of editing is adjustable. I did not open either article. OFFICIAL: [help index](https://docs.wisprflow.ai/llms.txt)
- Dictionary, snippets and Styles. OFFICIAL: [wisprflow.ai/developers](https://wisprflow.ai/developers); [help index](https://docs.wisprflow.ai/llms.txt)
  - The personal dictionary learns custom words. Dictionaries and snippets can be bulk-imported and shared across a team.
  - Snippets hold recurring text such as bug reports and checklists.
  - "Flow Styles" has its own setup article, which I did not read.
- Developer-oriented features: recognises technical terms (e.g. Supabase), handles camelCase and snake_case, and supports Cursor/Windsurf file tagging. OFFICIAL: [wisprflow.ai/developers](https://wisprflow.ai/developers)
- Command Mode. OFFICIAL: [How to use Command Mode](https://docs.wisprflow.ai/articles/4816967992-how-to-use-command-mode)
  - What it does: rewrite selected text, draft new text, or search the web, all by voice.
  - Shortcut: hold Fn+Ctrl (Mac) or Ctrl+Win+Alt (Windows), speak, then release.
  - Example commands: "Make this more concise", "Turn this into bullet points", "Translate this into Spanish".
  - Web search opens Perplexity. "Hey Flow" or "ask perplexity" also triggers a command.
  - Requirements: Pro, an active trial or Enterprise. It is off by default under Settings → Experimental.
  - Platforms: full on Mac/Windows. iOS has voice search only, with no in-place editing.
  - Languages: the shortcut works in any dictation language, but iOS trigger phrases are English-only.
- Command Mode and transcript formatting use LLM subprocessors (OpenAI, Anthropic, Cerebras, Baseten, Fireworks AI). This is a search-result summary of Wispr's subprocessor documentation, and I did not open the page itself. OFFICIAL: [Subprocessors & Third-Party Security](https://docs.wisprflow.ai/articles/5375461355-subprocessors-third-party-security)
- The model approach is an ensemble of ASR engines. Flow dynamically picks the most accurate engine per language, uses "accent confidence scoring" to choose between candidate transcripts, and applies a formatter fine-tuned on real user edits. OFFICIAL: [CTO blog, 19 Jan 2026](https://wisprflow.ai/research/supporting-languages)
- Other products in the app: Notetaker (meeting transcription with speaker ID) and Scratchpad (notes). OFFICIAL: [pricing](https://wisprflow.ai/pricing); [help index](https://docs.wisprflow.ai/llms.txt)

### Inferences
- The core interaction is "speak, then text appears where the cursor is". For a tutor web app, Flow can only fill the app's text box. It cannot speak answers back, and it gives the app no event stream.
- Command Mode is an end-user LLM-editing feature on the user's machine, not something a third-party app can invoke.

### Gaps
- I did not read the Styles, Backtrack or Auto Cleanup articles, so the exact tone options and the exact backtrack trigger phrases (e.g. "actually, I meant") are unconfirmed. The API doc confirms only that self-correction exists.
- I found no official guidance on whispering. The closest article is "Using Wispr Flow Discreetly: Microphone Guide" ([index](https://docs.wisprflow.ai/llms.txt)), which I did not read. I also found nothing on noise robustness.

## 2. Languages, Indian languages, code-mixing, script, accuracy and latency

### Takeaway
- Flow claims 100+ languages. The help center rates Hindi among its strongest.
- Hinglish (romanised Hindi mixed with English) is a separate variant that must be selected manually.
- Tamil and Bengali must also be selected explicitly. Flow cannot identify them from speech.
- Flow records one language per dictation, and code-switching is officially "less reliable".
- Wispr publishes no WER or latency figures. Reviews from Indian users about Hindi/Hinglish are mixed, and some call it poor.

### Cited Findings
- Language support:
  - 100+ dictation languages, with varying accuracy. OFFICIAL: [Accuracy & limitations](https://docs.wisprflow.ai/articles/4048537120-What-to-expect-from-Flow:-accuracy-and-known-limitations)
  - Accuracy is strongest in English, Cantonese, Chinese, Hindi, French, Spanish, Korean, Portuguese and Russian. OFFICIAL: [same](https://docs.wisprflow.ai/articles/4048537120-What-to-expect-from-Flow:-accuracy-and-known-limitations)
  - Full punctuation and capitalisation cover 33 languages. Other languages get "lighter or plainer formatting". OFFICIAL: [same](https://docs.wisprflow.ai/articles/4048537120-What-to-expect-from-Flow:-accuracy-and-known-limitations)
- Language detection:
  - Flow detects one language per dictation, not per word. OFFICIAL: [Use Flow with multiple languages](https://docs.wisprflow.ai/articles/3191899797-use-flow-with-multiple-languages)
  - If you switch languages mid-dictation, the language spoken longest is recorded. Mixed-language speech is "less reliable". Cleanup keeps mixes like Hinglish intact rather than translating them, unless a custom instruction asks for translation. OFFICIAL: [Accuracy & limitations](https://docs.wisprflow.ai/articles/4048537120-What-to-expect-from-Flow:-accuracy-and-known-limitations)
  - Flow can identify only 23 languages from speech alone. Hindi is the only Indian language among them.
  - Tamil and Bengali appear on the "must be selected explicitly" list, which also says to select only one such language at a time.
  - Auto-detect exists on Mac, Windows and iOS but not on Android.
  - OFFICIAL: [multiple languages](https://docs.wisprflow.ai/articles/3191899797-use-flow-with-multiple-languages)
- Hinglish and script output:
  - Hinglish = "Hindi written in Latin letters, with English formatted normally". It is not auto-detected.
  - Selecting Hindi plus English does NOT produce Latin-script Hindi. Hindi and Hinglish are mutually exclusive choices.
  - Hindi/Urdu gets an extra verification step that adds processing time.
  - OFFICIAL: [multiple languages](https://docs.wisprflow.ai/articles/3191899797-use-flow-with-multiple-languages)
  - The CTO writes that Hindi speakers favour Devanagari but prefer romanised script for Hinglish. Flow outputs romanised Hindi ("tum kya kar rahe ho") without switching scripts, and code-mixing support is "ongoing". OFFICIAL: [Why supporting 100 languages is hard, 19 Jan 2026](https://wisprflow.ai/research/supporting-languages)
- Other Indian languages:
  - The official help pages I read explicitly name only Hindi, Hinglish, Tamil and Bengali. A search summary says Wispr's language list also names Marathi, Telugu, Malayalam, Kannada, Gujarati and Punjabi, but I did not verify that against a full official list. OFFICIAL (via search): [Speak in 100+ languages](https://docs.wisprflow.ai/articles/5949239711-speak-in-100-languages)
  - I found no confirmation of Odia.
  - TechCrunch reports a plan to support switching between English and Indian languages beyond Hindi within 12 months of May 2026. Wispr employs two full-time linguistics PhDs on this work. THIRD-PARTY: [TechCrunch](https://techcrunch.com/2026/05/09/voice-ai-in-india-is-hard-wispr-flow-is-betting-on-it-anyway/)
- Accuracy numbers:
  - Flow says it "cut transcription error rates by more than half" in internal tests for languages where standard models did poorly (Hindi, Marathi, Thai and Tamil are named as weak for standard models). No absolute WER is given.
  - Accuracy "can still decrease with very strong or mixed accents."
  - OFFICIAL: [CTO blog](https://wisprflow.ai/research/supporting-languages)
  - TechCrunch gives no accuracy figures. THIRD-PARTY: [TechCrunch](https://techcrunch.com/2026/05/09/voice-ai-in-india-is-hard-wispr-flow-is-betting-on-it-anyway/)
- Latency: the API docs call it "blazing fast" but publish no figures. Harder languages add about 1 s. OFFICIAL: [API intro](https://api-docs.wisprflow.ai/introduction.md); [multiple languages](https://docs.wisprflow.ai/articles/3191899797-use-flow-with-multiple-languages)
- The hackathon page states that "Flow detects the language you speak, so you can build in any Indian language and switch mid-sentence." OFFICIAL (Scaler/Wispr): [hackos.scaler.com/wispr](https://hackos.scaler.com/wispr). This is a marketing claim that conflicts with the help center: one language per dictation, Hinglish not auto-detected, Tamil/Bengali must be selected manually.
- User reviews of Hindi/Hinglish:
  - G2 reviewers report weak Hindi spellings when switching between Hindi and English. One calls Flow "really poor" with Hindi/Hinglish and says they could not use it. Others report it works about 95% of the time. THIRD-PARTY: [G2 reviews](https://www.g2.com/products/wispr-flow/reviews_and_filters), via search summary; I did not read the individual reviews.

### Inferences
- For JEE/NEET content (formulae, chemical names, Hindi-medium terminology), expect clean output for English and Hinglish/Hindi.
- Pure Tamil, Bengali, Telugu or Marathi dictation will need manual language selection per user. Mid-sentence switching between English and those languages is unlikely to work reliably today.
- A tutor app should not assume Flow returns a consistent script. It should accept both Devanagari and romanised Hindi.
- Math notation (e.g. "x squared", integrals) is undocumented. The dictionary and snippets are the only official levers for domain terms.

### Gaps
- I found no official complete list confirming Marathi, Kannada, Gujarati, Malayalam, Punjabi or Odia, and no per-language quality notes for them.
- There is no published WER, latency number or Indian-English accent benchmark. Handling of whispering and noise is undocumented.

## 3. Developer API, SDK, MCP and integration surface

### Takeaway
- Wispr DOES have a documented developer API: the "Voice Interface API" at api-docs.wisprflow.ai. It offers a WebSocket streaming endpoint, REST endpoints, a warm-up endpoint and client-side JWT auth.
- The same cleanup pipeline runs through it, with rich optional context (dictionary words, text around the cursor, page content, chat history).
- Access is by "exclusive access": an organisation must be approved by Wispr (enterprise@wisprflow.ai) and pays per usage token.
- Flow's MCP server is read-only and exposes Notetaker meetings and notes only, not dictation transcripts.
- Without API approval, the realistic integration path is that Flow types into the web app's text box.

### Cited Findings
- API scope. OFFICIAL: [API introduction](https://api-docs.wisprflow.ai/introduction.md); [docs index](https://api-docs.wisprflow.ai/llms.txt)
  - It converts audio to text "optimized to output text in the user's style". It supports 100+ languages and applies auto-edits, filler removal and name correction.
  - The docs pages are: WebSocket API (recommended), REST API (slower), REST with API-key auth, REST with client auth, Warm Up API, Generate/Revoke client token (JWT), and OpenAPI specs.
- Access. OFFICIAL (via search summary of the quickstart page): [Quickstart](https://api-docs.wisprflow.ai/quickstart.md)
  - The API is "only available by exclusive access". The organisation must be approved by the Flow team before using the dashboard at platform.wisprflow.ai. Keys are created under API Keys and shown once. The contact is enterprise@wisprflow.ai.
  - I found no self-serve signup.
- Billing. OFFICIAL: [Usage & Billing](https://api-docs.wisprflow.ai/usage_billing.md)
  - "All models are charged based on usage tokens". You add a payment method in Developer Platform Billing and are billed monthly once credits run out. Payment details are "outlined in your contract".
  - There are no dashboard rate limits. The docs only say to "use the API in your code responsibly".
  - No prices are published.
- WebSocket endpoints. OFFICIAL: [WebSocket API](https://api-docs.wisprflow.ai/websocket_api.md)
  - API-key endpoint: `wss://platform-api.wisprflow.ai/api/v1/dash/ws?api_key=Bearer <KEY>`
  - Client-key endpoint (recommended): `.../dash/client_ws?client_key=Bearer <CLIENT_KEY>`
- WebSocket protocol. OFFICIAL: [WebSocket API](https://api-docs.wisprflow.ai/websocket_api.md)
  - Messages: `auth`, which can carry language and context, then `append` (base64 or binary 16 kHz mono int16 PCM WAV packets, ideally 1 s each), then `commit`.
  - Responses: `status:"text"` with `final` (true/false), `body.text` and `body.detected_language`.
  - The docs say partial results arrive "roughly every 30 seconds", so streaming is coarse. The server closes the socket after the final result. An optional MessagePack mode exists.
- Request schema. OFFICIAL: [Request Schema](https://api-docs.wisprflow.ai/request_schema.md)
  - `audio`: base64 16 kHz WAV, max 25 MB or 6 min.
  - `language`: array of ISO 639-1 codes. One code forces that language. Omitting it auto-detects, which is "less accurate".
  - `context` fields:
    - `app{name,type: email|ai|other}`
    - `dictionary_context[]`
    - `user_first_name` / `user_last_name`
    - `textbox_contents{before_text, selected_text, after_text}`
    - `screenshot`, `content_text`, `content_html`
    - `conversation{id, participants, messages[{role,content}]}`
  - The request-schema page does not document the response.
- The REST API exists (POST, slower). There is an `rest_api_v2.yaml` OpenAPI spec. OFFICIAL: [docs index](https://api-docs.wisprflow.ai/llms.txt)
- Earlier history: a March 2025 press release announced an enterprise API for customising Flow inside enterprise software. THIRD-PARTY (older): search snippet of [AI Journal press release](https://aijourn.com/?p=286098)
- The wisprflow.ai/developers marketing page shows only an image labelled "Wispr Flow dictation API feature". It has no signup, SDK or MCP details. OFFICIAL: [wisprflow.ai/developers](https://wisprflow.ai/developers)
- MCP server. OFFICIAL: [Connect an MCP client](https://docs.wisprflow.ai/articles/9551372685-connect-an-mcp-client-to-wispr-flow-remote-mcp-server)
  - It is a remote, read-only MCP server (URL shown under Settings → MCP), available on Mac and Windows. It requires Notetaker access, uses OAuth browser sign-in, and is blocked by a HIPAA BAA.
  - It exposes meeting summaries, transcripts, notes, attendees and calendar events.
  - It does NOT expose dictation history.
  - Clients with one-click setup: Claude, ChatGPT, Gemini and Cursor.
- No SDK, embeddable widget or webhooks are documented. A third-party review claims webhook support, but I could not find it in Wispr's docs. THIRD-PARTY claim, unverified (from search summary).
- Hackathon guidance: Flow "types wherever your cursor is" and works with any editor or AI tool (ChatGPT, Claude, Cursor). The page does not mention API access for participants. OFFICIAL: [hackos.scaler.com/wispr](https://hackos.scaler.com/wispr)

### Inferences
- Three integration tiers for a tutor:
  - (a) Zero-integration: the student runs Flow on their device and dictates into the tutor's text box. That text box can be a web textarea or a mobile input, since the iOS keyboard and Android bubble work in any app. The app receives plain text through ordinary input events.
  - (b) Voice Interface API, if the team can get approval. Real in-app voice capture with Flow cleanup, plus `dictionary_context` for syllabus terms and `content_text`/`conversation` for tutor context.
  - (c) Pair (a) with a separate ASR/TTS stack (e.g. Indian-language STT/TTS vendors) for the tutor's speaking-back and for languages Flow handles weakly.
- Because API access requires approval and a contract, the team should ask Wispr organisers during the Round 2 master class rather than plan on it.
- Since the textbox is the interface, the app should design input boxes with large fields and visible focus. Detect paste-style bursts to distinguish dictated text from typed text, if analytics matter.
- The MCP server is irrelevant to tutoring, since it covers meetings only.

### Gaps
- I found no confirmation of whether hackathon participants get API keys or credits.
- API pricing per token is not published. The response schema for REST is unverified.
- The 30 s partial-result interval looks odd for real-time use and should be verified live.

## 4. Pricing, free limits, privacy and offline

### Takeaway
- Plans: Free (weekly word cap), Pro at $12/user/mo annual or $15 monthly, Growth (SSO, HIPAA BAA), and Enterprise (custom).
- India annual pricing of about ₹320/mo was introduced in Dec 2025. Students get 50% off Pro.
- Hackathon Round 1 participants get 1 month of Pro free.
- Flow is SOC 2 Type II and ISO 27001 certified, and HIPAA is available with a BAA on Growth and Enterprise.
- Processing is in the cloud and dictation does not work offline. Privacy Mode (zero data retention) is off by default.

### Cited Findings
- Plans. OFFICIAL: [pricing](https://wisprflow.ai/pricing)
  - Free: $0, 100+ languages, dictionary, snippets, Notetaker with a weekly meeting limit, "limited words per week".
  - Pro: $15/user/mo monthly or $12 annual. Unlimited dictation plus team features.
  - Growth: $18–$33/user/mo range shown. Adds SSO/SAML, HIPAA with a BAA, and admin control over model training.
  - Enterprise: custom pricing. Adds SCIM, audit logs and SLAs.
  - Students 50% off Pro, educators 40% off. SOC 2 Type II and ISO 27001 on all plans.
- The /developers page says each teammate gets 14 days of Pro before billing. OFFICIAL: [developers](https://wisprflow.ai/developers)
- Free word limits. OFFICIAL: [Plans, upgrades and word limits on Android](https://docs.wisprflow.ai/articles/4877130308-plans-upgrades-and-word-limits-on-android)
  - Mobile (Android and iOS, shared): 3,000 words per week. Slow-down starts at 2,500 and the hard block at 3,000. In-app copy may still say 1,000.
  - Desktop has a separate allowance whose size is not stated.
  - The allowance resets on Sunday or Monday.
- India pricing. THIRD-PARTY: [TechCrunch](https://techcrunch.com/2026/05/09/voice-ai-in-india-is-hard-wispr-flow-is-betting-on-it-anyway/)
  - India-specific annual pricing of ₹320 (~$3.4)/mo since Dec 2025, versus $12 globally.
  - Wispr aims eventually for ₹10–20/mo.
- Hackathon perks: Round 1 builders get 1 month of Flow Pro free. Winners get 12 months of Pro per member. OFFICIAL: [hackos.scaler.com/wispr](https://hackos.scaler.com/wispr)
- Privacy Mode. OFFICIAL (via search summary): [Privacy Mode & Data Retention](https://docs.wisprflow.ai/articles/6274675613-privacy-mode-data-retention)
  - It is zero data retention: audio is processed and discarded, and subprocessors are bound to ZDR.
  - It is OFF by default. When off, dictation data may be used to improve Flow.
  - Enterprises can enforce ZDR and auto-delete local data.
- A third-party blog claims third-party LLMs delete data after 30 days for non-Privacy-Mode users. I did not verify this. THIRD-PARTY.
- Offline: dictation is transcribed in the cloud, so a connection failure delays results. OFFICIAL: [Accuracy & limitations](https://docs.wisprflow.ai/articles/4048537120-What-to-expect-from-Flow:-accuracy-and-known-limitations)
- There is no on-prem or offline deployment. OFFICIAL (via search summary): [Enterprise privacy & security overview](https://wisprflow.ai/post/enterprise-privacy-and-security-overview)
- The only offline feature is Notetaker meeting recording. OFFICIAL: [help index](https://docs.wisprflow.ai/llms.txt)

### Inferences
- Students under 18 (most Class 9–12 students) and data-consent questions matter if the tutor relies on student-installed Flow. Privacy Mode being off by default means student audio may be used for training unless the student turns it on.
- The free mobile cap of 3,000 words/week is probably enough for a tutoring demo. It may be tight for heavy daily study.
- Low-connectivity Tier-2/3 contexts are a real constraint, since there is no offline mode.

### Gaps
- The desktop free word cap is not stated.
- I found nothing on the minimum age for accounts or on data residency in India.

## 5. Scaler x Wispr "India Runs on Voice" hackathon and known complaints

### Takeaway
- The hackathon runs 5 Nov–13 Dec 2026 in three rounds. Round 2's single problem statement went live 27 Nov with submissions due 29 Nov. The on-campus finale is 13 Dec.
- Education is one of five tracks (example: "spoken quizzes in a student's own language").
- Teams are expected to build "hands-free with Wispr Flow", meaning they use Flow to dictate into their editors and AI tools. Detailed rules and criteria are released per round.
- Common product complaints: Hindi/Hinglish quality, Windows resource use and reliability, and privacy.

### Cited Findings
- Hackathon details. OFFICIAL: [hackos.scaler.com/wispr](https://hackos.scaler.com/wispr)
  - Registration closed 27 Nov 2026, 11:59 pm IST.
  - Round 1 (online warm-up): Idea (5 Nov), Prompt (13 Nov), Impact (20 Nov). Closed 26 Nov.
  - Round 2 (online build): one shared problem statement "rooted in a real Indian need", live 27 Nov, due 29 Nov, shortlist on 2 Dec. Teams of up to 3. Includes an online master class with Wispr.
  - Round 3: in-person finale on 13 Dec in front of Wispr leadership, AI founders and investors.
- Tracks: Civic services, Healthcare, Education, Small business, and Everyday access (older users, disabilities). Sample city briefs: Bengaluru, Madurai, Patna, Indore, Kolkata. OFFICIAL: [same](https://hackos.scaler.com/wispr)
- How participants should use Flow: "built hands-free with Wispr Flow". Flow types wherever the cursor is and works with ChatGPT, Claude and Cursor. "Flow detects the language you speak... build in any Indian language and switch mid-sentence." OFFICIAL: [same](https://hackos.scaler.com/wispr)
- Prize pool of ₹30 L:
  - 1st ₹7 L, 2nd ₹5 L, 3rd ₹3 L
  - 4th–15th: ₹1.25 L each
  - Top-3 members also get 12 months of Pro
  - Other rewards: investor pitch, Singapore trip, Wispr job interview
- Judging criteria and submission requirements are "shared when that round goes live" and are not public on the page. Eligibility: in India and 18+. OFFICIAL: [same](https://hackos.scaler.com/wispr)
- India market context. THIRD-PARTY: [TechCrunch](https://techcrunch.com/2026/05/09/voice-ai-in-india-is-hard-wispr-flow-is-betting-on-it-anyway/)
  - India is Wispr's second-largest market by users and revenue (CEO Tanay Kothari) and 14% of installs (Sensor Tower, Oct 2025–Apr 2026). It is only ~2% of in-app purchase revenue.
  - Usage is about 50:50 desktop/mobile, and adoption is spreading to students.
  - Counterpoint's Neil Shah: "India is the ultimate stress test for voice AI."
- Complaints. THIRD-PARTY: [G2](https://www.g2.com/products/wispr-flow/reviews_and_filters); [Product Hunt reviews](https://www.producthunt.com/products/wisprflow/reviews); via search summaries, individual reviews not read.
  - G2 reviewers say Hindi/Hinglish is weak or unusable for some users.
  - Product Hunt review summaries cite uneven Windows reliability, high CPU/RAM use, setup friction and privacy/support concerns.
  - Reddit-derived claims of ~800 MB RAM and 8% idle CPU on Windows (Electron) are unverified. So is a keystroke-logging allegation repeated on Trustpilot.

### Inferences
- Round 2's problem statement was released on 27 Nov and is not on the public page. The team must take it from the participant dashboard.
- A tutor that uses Flow for student input and spends its engineering on pedagogy, Indian-language TTS and content fits the "built hands-free" framing. Judges from Wispr will likely value visible, central Flow usage.

### Gaps
- The Round 2 problem statement, judging rubric and any rule on whether the product itself must integrate Flow (versus only being built with Flow) are not publicly visible.
- I found no direct Reddit threads from Indian users. The evidence is review-site summaries.
