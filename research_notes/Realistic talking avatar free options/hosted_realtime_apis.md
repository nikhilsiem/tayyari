# Hosted real-time (streaming) talking-avatar APIs: free tiers, BYO audio, custom face (as of late Nov 2026)

Research date: 2026-11-29. Network limits: bey.dev (Beyond Presence) could not be reached, and d-id.com/pricing/api returned no pricing content. Those rows rely on aggregators and are marked as such. The Medium 10-provider evaluation returned a 403 error.

Summary table. "BYO audio" means the avatar lip-syncs to audio we supply (for example Gnani or Sarvam TTS) instead of the vendor's own TTS.

| Provider | Free / trial | Paid $/min (approx) | BYO audio | Custom face | LiveKit plugin | Notes |
|---|---|---|---|---|---|---|
| Simli | 50 min/month free (official). Akapulu also reports $10 signup credit. | $10/mo for 1,000 min (~$0.01). $49 for 5,500. $249 for 27,500. Enterprise as low as $0.005 | Yes (core product, "face layer") | Paid plans only per pricing page: Hobby 1/mo, Pro 5/mo, Scale 25/mo. Free tier lists no custom avatars | Yes (Python) | By far the cheapest. Hobby at $10 covers a 30-student pilot |
| HeyGen LiveAvatar | Testing: 5 min FULL or 10 min LITE (help page). Akapulu reports 10 credits/month | LITE 1 credit/min. ~$0.095/min on the $19/200-credit plan. $99 Essential = 1,000 LITE min | Yes (LITE mode) | Not verified for LiveAvatar | Yes (Python) | HeyGen for Startups: 20K API credits for $1,000, accelerator alumni only |
| Anam (Cara) | 30 min/month, 3-min max conversation, watermark on embed | $12/mo for 50 min, then $0.16, $0.14, $0.12, $0.11/min. Enterprise from $0.04 | Yes (audio passthrough, beta, pcm_s16le) | Yes, unlimited custom avatars from an uploaded image, including on Free | Yes (Py + Node) | Startup credits via a partner perk site (amount unclear) |
| Tavus (Phoenix) | 20 free CVI min, 5-min max conversation, stock faces only | $22/mo for 60 min. $59 for 175 min. Overage $0.26 to $0.35/min | Yes (Echo mode) | Starter and above (1 slot). Tavus replicas usually come from video, not one photo (unverified) | Yes (Py + Node) | 30-s minimum charge per conversation. Billed even if nobody joins |
| Beyond Presence | ~40 min (2K credits) per aggregators | Speech-to-Video €0.175 to €0.0875/min | Yes (Speech-to-Video API) | Stock on free. Custom on paid (unverified) | Yes (Py + Node) | Official site unreachable from here |
| LemonSlice | Free = featured avatars, no API | Starter $8/mo, 41 API min, overage $0.22. "As low as $0.048" | Yes (via LiveKit plugin, inferred) | Custom on paid (from one image, per marketing, unverified) | Yes (Py + Node) | Billed from request to termination, idle included |
| D-ID (Agents/Streams) | Trial ~14 days, a few minutes, full-screen watermark (aggregators conflict) | API plans from ~$18/mo (aggregator) | Streams accepts audio (not verified this round) | Yes, photo-based (long-standing feature) | Yes (Py + Node) | Watermark on trial makes it a poor fit for a demo |
| Akool streaming | 5 min free streaming session (aggregator) | 1 to 1.2 credits per 10 s at 1080p. API needs Pro Max+ | Unverified | Unverified | No | |
| bitHuman | 99 credits/month (aggregator, conflicting) | Creator $20/mo, 500 cloud min (~$0.04) | Yes (LiveKit plugin, audio-driven) | Yes (image to agent, per marketing) | Yes (Python) | Can run on-device or self-hosted. 720p max reported |
| Hedra (Live/Character) | Not published | Not published for real-time | Unverified | Yes (Character-3, single image, batch) | No plugin listed | |
| Azure TTS Avatar real-time | Azure free account credit only (unverified) | Rate not readable on the pricing page | No. Driven by Azure TTS text, so not BYO audio | Custom avatar needs a limited-access application | No | Not in India regions |
| Soul Machines | n/a | n/a | n/a | n/a | No | Entered receivership 5 Feb 2026 (one source) |
| UneeQ, NVIDIA ACE hosted | No public self-serve free tier found | Enterprise | ACE Audio2Face is audio-driven but 3D/self-hosted | n/a | No | Not researched in depth (gap) |
| New entrants (LiveKit list) | Avatario, AvatarTalk, Keyframe, Protoface, Runway, Spatius, Synthesia, TruGen, Akapulu (Pipecat) | Not researched | Plugins are audio-driven by design | ? | Yes | |

## Which provider gives the most free usable minutes for real-time, audio-driven avatars with a custom face?

### Takeaway
On a strict $0 budget, Anam is the only verified option that combines a free custom face from an image with BYO audio (passthrough). Its limits are 30 min/month, a 3-minute cap per conversation, and a watermark. Simli gives the most free minutes (50 per month, possibly plus a $10 credit), but its pricing page lists custom avatars only on paid plans. Simli Hobby at $10/month (1,000 minutes, 1 custom avatar) is by far the best near-zero option, and the code already exists.

### Cited Findings
- Simli plans:
  - Free $0 with 50 min/month, 1 concurrent session, no custom avatars listed.
  - Hobby $10/mo with 1,000 min, 2 concurrent sessions, 1 custom avatar/mo.
  - Pro $49 with 5,500 min and 5 avatars. Scale $249 with 27,500 min and 25 avatars.
  - Enterprise as low as $0.005/min, with zero-data-retention option.
  - Watermark and startup program not mentioned.
  — [Simli pricing](https://www.simli.com/pricing)
- Akapulu index (Sep 2026) reports Simli gives "$10 on signup plus 50 min/month" and says pricing is visible only after signup. This partly conflicts with the now-public pricing page. — [Akapulu pricing index](https://blog.akapulu.com/p/real-time-avatar-api-pricing-index/)
- Anam plans:
  - Free: 30 min/mo, 1 session, 3-min max conversation, watermark not removed, no overage, no card required.
  - Starter: $12/mo for 50 min, $0.16/min extra, 5-min cap, still watermarked.
  - Explorer: $49 for 250 min, removes the watermark.
  - All plans include unlimited custom avatars (image upload in the Lab, or text-prompt generation).
  — [Anam pricing](https://anam.ai/pricing)
- Tavus developer plans:
  - Free: 20 CVI min, no custom face slots, 16 stock faces, 1 session, 5-min max conversation.
  - Starter: $22/mo for 60 min with 1 custom face and no watermark.
  - Builder: $59 for 175 min, $0.35/min extra.
  - 30-s minimum charge. Conversation is billed at creation even if no one joins. `test_mode` is free.
  - The page contained multiple conflicting versions. Akapulu says the $22/60-min figure is stale and that the live page shows $59 for 100 min.
  — [Tavus pricing](https://www.tavus.io/pricing); [Akapulu](https://blog.akapulu.com/p/real-time-avatar-api-pricing-index/)
- HeyGen LiveAvatar:
  - LITE mode (bring your own STT/LLM/TTS) costs 1 credit/min. FULL costs 2 credits/min.
  - Free testing is 5 min FULL or 10 min LITE.
  - Essential is $99/mo for 1,000 credits, which equals 1,000 LITE minutes.
  - HeyGen pages are internally inconsistent.
  — [HeyGen LiveAvatar FAQ](https://help.heygen.com/en/articles/12758866-liveavatar-faq); [Introducing LiveAvatar](https://help.heygen.com/en/articles/12758516-introducing-liveavatar)
- Akapulu lists LiveAvatar at 10 credits/month free, with paid plans of $19 for 200 credits (~$0.095/min LITE) and $475 for 6,000. — [Akapulu](https://blog.akapulu.com/p/real-time-avatar-api-pricing-index/)
- Beyond Presence: free €0 with 2K credits, ~40 min, 1 session, stock avatars, API access. Speech-to-Video uses 50 credits/min. Starter is €49 for 14K credits. Aggregators only. — [apis.io](https://apis.io/plans/beyond-presence/beyond-presence-plans-pricing/); [xpay.sh](https://www.xpay.sh/saas-pricing/beyond-presence-ai/)
- Beyond Presence speech-to-video: €0.175, €0.10, €0.0875/min. Conversational: €0.35 to €0.175. Free 40 min. — [Akapulu](https://blog.akapulu.com/p/real-time-avatar-api-pricing-index/)
- Beyond Presence official docs: sessions up to 24 h. Requests fail with 402 when the allowance runs out unless usage billing is enabled. — [Bey docs concurrency](https://docs.bey.dev/production/concurrency.md)
- LemonSlice:
  - Free tier is chat with featured avatars only, with no custom avatars or API.
  - Starter ~$8/mo includes 41 API min, 3 concurrent calls, overage $0.22/min.
  - "As low as $0.048/min". Hosted pipeline adds $0.09/min. Idle time is billed.
  — [LemonSlice pricing](https://lemonslice.com/pricing)
- D-ID: aggregators say the trial is ~14 days with a few minutes and a watermark. One says the API trial gives 3 min of video plus 10 min of streaming with a full-screen watermark. Sources conflict. — [Activepieces](https://www.activepieces.com/blog/d-id-pricing-2026-every-plan-cost-and-limit); [Magic Hour review](https://magichour.ai/blog/d-id-ai-review)
- Akool: streaming avatar costs 1.2 credits per 10 s at 1080p. API access is Pro Max and above. Free tier includes 5 min of streaming-avatar time. — [Akool API pricing](https://www.akool.com/api-pricing); [Wavespeed](https://wavespeed.ai/blog/cost-and-billing/akool-pricing-2026/)
- bitHuman: Free is 99 credits/month. Creator is $20/mo with 2,000 credits, 500 cloud min or 1,000 on own hardware, and up to 7 avatars. Aggregators only. — [itechguides](https://www.itechguides.com/best/ai-avatar-generators/bithuman/)
- Akapulu Labs (new entrant): 20 lifetime credits. Plugin (BYO audio) costs about $0.087 to $0.098/min. Pipecat plugin only. Akapulu is the author of the index above. — [Akapulu](https://blog.akapulu.com/p/real-time-avatar-api-pricing-index/)

### Inferences
- Rough free-minute ranking for BYO audio: Simli 50/mo (custom face likely paid), Beyond Presence ~40 (stock faces), Anam 30/mo (custom face OK, watermark, 3-min cap), Tavus 20 (stock only), LiveAvatar 10 LITE, Akool 5.
- With the Vigya portrait, only Anam is free today. Simli costs $10, Tavus $22 to $59, LiveAvatar ~$19.
- For a 30-student pilot: 30 students × 30 min = 900 min. That costs about $10 on Simli Hobby, $95 to $150 on Anam, and $300+ on Tavus.
- Stacking free tiers across vendors (Anam free, Simli free, Bey free) covers a hackathon demo but not a pilot.

### Gaps
- Whether the Simli free tier allows uploading one custom face. The FAQ answers were not in the fetched content. Verify in app.simli.com/faces.
- Simli watermark policy on Free.
- D-ID official API trial numbers (page not readable).
- Beyond Presence official pricing (host blocked).

## Which look most photorealistic, and which still look uncanny?

### Takeaway
No independent head-to-head benchmark exists. Every benchmark found is vendor-run. The frequently cited top tier for photoreal real-time is Anam Cara, HeyGen LiveAvatar, and Tavus Phoenix. Simli Trinity and LemonSlice are typically cheaper and lighter. Crude 2D or older models (D-ID-style photo animation, Azure avatar) look more stiff. Treat all of this as directional and test with the Vigya portrait.

### Cited Findings
- Anam's July 2026 study had 80 raters hold 16 live conversations across Anam Cara-4, HeyGen LiveAvatar, LemonSlice 2.1 and Tavus Phoenix-4. Anam claims it is the leader, but this is a vendor claim. — [Anam latency benchmark](https://anam.ai/tools/latency-benchmark); [Anam compare](https://anam.ai/compare)
- A HeyGen roundup calls LiveAvatar the "most alive" rendering. This is also vendor-authored. — [HeyGen blog](https://www.heygen.com/blog/best-real-time-ai-avatar-platforms)
- bitHuman is reported at 720p max and described as less suited to high-resolution output. — [itechguides](https://www.itechguides.com/best/ai-avatar-generators/bithuman/)
- A third-party blog compares Anam, Tavus, Hedra and Simli on looking human. Content not fetched. — [samy-portfolio](https://samy-portfolio.pages.dev/blog/2026/ai-avatar-platforms-compared)

### Inferences
- Lip-sync on audio-driven models is phoneme- and acoustics-based, so Hindi and Dravidian-language audio should drive lips reasonably on all of them. No vendor publishes Indic-specific lip-sync evaluations (gap).
- An AI-generated portrait may render better on single-image models (Simli, Anam, LemonSlice, bitHuman) than on video-trained replica systems (Tavus).

### Gaps
- No independent realism scores. Medium "subjective evaluation of 10 providers" blocked (403): https://medium.com/@ggarciabernardo/the-live-avatar-landscape-apis-transport-and-subjective-evaluation-of-10-leading-providers-5b5b6e8a54dc
- No Indian-language lip-sync quality data for any vendor.

## Which integrate easily with LiveKit or plain WebRTC in a browser and accept our own audio?

### Takeaway
LiveKit Agents now lists 16 avatar plugins, and all are designed to be driven by the agent's TTS audio, so in principle any of them is "BYO audio" inside LiveKit. For a browser-only Next.js app without a Python agent, the documented options are:
- Simli: JS SDK or raw WebRTC with a backend token route.
- Anam: JS SDK audio passthrough with `pcm_s16le`.
- Tavus: Echo mode.
- HeyGen LiveAvatar: LITE mode.
- Beyond Presence: Speech-to-Video.

### Cited Findings
- LiveKit avatar plugins: Anam, Avatario, AvatarTalk, Beyond Presence, bitHuman, D-ID, Keyframe, LemonSlice, LiveAvatar, Protoface, Runway, Simli, Spatius, Synthesia, Tavus, TruGen. Python-only plugins: Avatario, AvatarTalk, bitHuman, Keyframe, LiveAvatar, Simli, Spatius, Synthesia. — [LiveKit avatar docs](https://docs.livekit.io/agents/models/avatar/)
- Simli LiveKit plugin: `livekit-agents[simli]~=1.8`, configured with `SimliConfig(api_key, face_id)`. Faces are uploaded at app.simli.com/faces, with an optional `emotion_id`. — [LiveKit Simli plugin](https://docs.livekit.io/agents/models/avatar/plugins/simli.md)
- Simli integration paths: LiveKit Agents, Pipecat, JavaScript SDK (browser, needs a backend session-token route), Python SDK, raw WebRTC. Current model referenced is "Trinity-2". There is a Next.js Gemini Live starter. — [Simli docs](https://docs.simli.com/)
- Anam audio passthrough: set `disableInputAudio: true` and create an audio input stream with `pcm_s16le`. Docs conflict on 16 kHz vs 24 kHz native (it resamples). Passthrough is beta. Anam bills streaming time and TTS is billed separately. — [Anam custom TTS](https://docs.anam.ai/examples/custom-tts); [Anam cookbook passthrough](https://anam.ai/cookbook/python-audio-passthrough-tts)
- Tavus Echo mode bypasses Perception, STT, LLM and TTS and streams supplied audio (base64) into the face. Interrupt logic is up to the client, and it is incompatible with perception. — [Tavus Echo mode](https://docs.tavus.io/sections/conversational-video-interface/echo-mode)
- LiveAvatar LITE: the developer supplies STT, LLM and TTS, and LiveAvatar renders synced video. — [HeyGen LiveAvatar FAQ](https://help.heygen.com/en/articles/12758866-liveavatar-faq)
- Azure avatar real-time is driven by Azure TTS. Regions: Southeast Asia, North Europe, West Europe, Sweden Central, South Central US, West US 2, with no India region. TTS, STT and OpenAI are billed separately. — [Azure TTS avatar overview](https://learn.microsoft.com/azure/ai-services/speech-service/text-to-speech-avatar/what-is-text-to-speech-avatar)
- Vendor latency claims: Tavus 134 ms audio-to-video, Anam ~150 to 180 ms, Simli under 300 ms, HeyGen time to first frame under 300 ms.
  - Anam's full-pipeline median reply: Anam 1.24 s, HeyGen 1.82 s, Tavus 1.86 s, LemonSlice 2.10 s.
  - Connection time in the same benchmark: Anam 1.42 s, HeyGen 3.66 s, Tavus 5.00 s, LemonSlice 9.72 s.
  — [Fora Soft](https://www.forasoft.com/learn/ai-for-video-engineering/articles-ai/real-time-avatar-lipsync-in-call); [Anam benchmark](https://anam.ai/tools/latency-benchmark)

### Inferences
- The existing simli-client 3.2.0 integration (browser, send PCM audio) is the shortest path. It needs Simli's expected audio format, historically PCM16 16 kHz mono (not re-verified this round), and a backend token route.
- Anam passthrough is the closest drop-in alternative in the browser with a free custom face.
- Azure is not BYO audio, so it would replace Gnani/Sarvam voices. Not suitable.

### Gaps
- Simli's exact current audio-format spec and whether simli-client 3.2.0 is still the current SDK major version.
- D-ID Streams and Beyond Presence browser BYO-audio specifics.

## Any startup programs (credits on request) from these vendors? Data policy for minors and India restrictions

### Takeaway
The only confirmed formal program is HeyGen for Startups. It is paid (discounted, not free) and limited to accelerator alumni. Anam credits reportedly flow through partner perk programs, with an unclear amount. No Simli, Tavus, Bey or LemonSlice startup programs were found, though emailing sales for pilot or edu credits is common. No vendor-specific child-data or India restrictions were found.

### Cited Findings
- HeyGen for Startups: one-time offer of $1,000 for 20K API credits (normally $10,000) or $7,500 for a 1-year Enterprise plan. Requires pre-Series B and accelerator graduates (YC, Techstars). New customers only. — [HeyGen for Startups](https://www.heygen.com/heygen-for-startups)
- A HeyGen blog states there have been no free API credits since Feb 2026. — [HeyGen blog](https://www.heygen.com/blog/best-ai-avatar-talking-head-apis)
- Anam credits are listed on a perk aggregator for "early-stage startups". The amount is inconsistent on the page ($4,300 vs $1,880). — [getaiperks](https://www.getaiperks.com/en/ai/free-anam-ai-credits)
- Data retention: zero data retention is Enterprise-only at Simli and LemonSlice. — [Simli pricing](https://www.simli.com/pricing); [LemonSlice pricing](https://lemonslice.com/pricing)
- Soul Machines entered receivership on 5 Feb 2026, according to one source. — [Akapulu](https://blog.akapulu.com/p/real-time-avatar-api-pricing-index/)

### Inferences
- With BYO audio, the avatar vendor receives only TTS output audio (the tutor's voice), not student audio or video. That minimizes minors' data exposure, which is a strong argument for Simli, Anam passthrough, LiveAvatar LITE or Tavus Echo over full-pipeline modes.
- All of these vendors are US/EU hosted. India's DPDP Act requires verifiable parental consent for processing children's (under 18) data. Keeping student mic and camera away from the avatar vendor avoids most of that.
- None of the free tiers explicitly forbid demo or commercial use.
  - Watermarks: Anam (Free and Starter embed) and D-ID (trial) apply them.
  - Tavus paid plans say "no watermark"; Free is unclear.
  - Simli: not stated.

### Gaps
- Explicit ToS clauses on users under 18 for each vendor were not checked.
- India-specific availability or blocking: none found for any vendor. Azure avatar has no India region, so expect latency from Southeast Asia.
- UneeQ, NVIDIA ACE hosted, Hedra Live real-time pricing, and the new LiveKit entrants (Runway Characters, Keyframe, TruGen, Spatius, Protoface, Avatario) were not researched in depth.
