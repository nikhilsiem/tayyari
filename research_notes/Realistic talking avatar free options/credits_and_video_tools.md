# Free credits, pre-rendered avatar video tools, and compliance for showcasing "Vigya" (Tayyari)

Research date: 2026-11-29. About 17 tool calls. Many pricing figures come from third-party 2026 blogs that disagree with each other; these are marked as conflicting or unverified. Re-check every number on the vendor's live page before relying on it.

## 1. Credit programs that could fund a realistic avatar

### Takeaway
For a bootstrapped Indian team, the most usable route is the self-serve Azure startup credit offer: $1,000 for 90 days, plus $4,000 for 180 days after business verification. Azure TTS Avatar runs real-time and batch in **Central India**, and Vigya's AI-generated portrait could become a custom Photo Avatar (VASA-1/VASA-2). However, custom avatars are Limited Access and need registration and approval. ElevenLabs Startup Grants (12 months, 33M credits) cover voice, not face. Google's $2k "Start" tier and the larger AWS, Google and Microsoft tiers mostly need investor or accelerator backing. IndiaAI compute is GPU-hours, aimed at model builders and needs DPIIT recognition. It is not a source of avatar SaaS credits.

### Cited Findings
**Microsoft for Startups (formerly Founders Hub)**
- From 2 July 2025 the "Founders Hub" name was retired. There are now two tracks: (a) an investor-network track, referral code only, which "starts at $100,000" in Azure credits; and (b) a self-service "Azure startup credit offer" of up to $5,000 for startups new to Azure — [Microsoft Learn: Changes to Microsoft for Startups](https://learn.microsoft.com/en-us/startups/changes-microsoft-for-startups)
- Self-serve offer: $1,000 in credits valid for 90 days, plus $4,000 valid for 180 days after business verification. Eligibility: no prior Azure account, a personal Microsoft account (MSA), and an eligible country. Universities, accelerators and incubators in the Investor Network can issue referral codes — [same page](https://learn.microsoft.com/en-us/startups/changes-microsoft-for-startups)
- Members who joined on or after 29 May 2026 activate credits through the Azure portal rather than the Startups portal — [Microsoft Learn Azure benefits page (search snippet)](https://learn.microsoft.com/en-gb/microsoft-for-startups/benefits/azure)
- Community reports (not official): credits are time-bound and are not extended. One user was blocked from activating with a "not eligible for an Azure free account" error — [MS Q&A](https://learn.microsoft.com/en-us/answers/questions/5885004/founders-hub-accepted-blocked-by-youre-not-eligibl); [MS Q&A extension request](https://learn.microsoft.com/en-us/answers/questions/5841355/foundershub-benefits-extension)
- ISV Success offers $5k–$50k in Azure credits but is B2B-focused and requires publishing on the commercial marketplace. It probably does not fit a B2C tutor — [Microsoft Learn](https://learn.microsoft.com/en-us/startups/changes-microsoft-for-startups)

**Azure AI Speech TTS Avatar (technical fit)**
- Two avatar types. **Video Avatar** is fine-tuned on about 10 minutes of video recordings and supports half or full body at 1080p or 4K, 25 fps. **Photo Avatar** is built from a single image using Microsoft's VASA-1 (head-only, batch and real-time) or VASA-2 (preview, upper-body, real-time only), at 512x512. Custom Photo Avatar needs "a photo along with about one minute of consent audio". A custom photo avatar can also come "from a character generated in Microsoft Foundry" — [Microsoft Learn: TTS avatar overview (updated 2026-11-24)](https://learn.microsoft.com/en-us/azure/ai-services/speech-service/text-to-speech-avatar/what-is-text-to-speech-avatar)
- Avatar languages match Azure TTS language support, so Hindi, Tamil, Telugu, Marathi, Bengali and Kannada neural voices should apply. Avatars can also run inside Voice Live (a real-time voice agent with an avatar). TTS is billed separately from the avatar — [same](https://learn.microsoft.com/en-us/azure/ai-services/speech-service/text-to-speech-avatar/what-is-text-to-speech-avatar)
- **Regions (updated 2026-11-26):** `centralindia` supports real-time avatar, batch avatar, custom avatar and custom photo avatar creation. It does NOT support custom video avatar training or voice sync. Training is available in westus2, southeastasia and westeurope. The other avatar regions are eastus, eastus2, southcentralus, swedencentral, northeurope, italynorth and francecentral (limited capacity) — [Microsoft Learn: Speech regions, TTS avatar tab](https://learn.microsoft.com/en-us/azure/ai-services/speech-service/regions?tabs=ttsavatar)
- Pricing pages list Standard avatar and Custom Photo/Video avatar real-time and batch per-minute rates, Photo Avatar creation per avatar, 4K rates, training per compute hour and endpoint hosting per hour. A footnote says avatar is billed per second. **The actual dollar figures could not be extracted (the page renders them dynamically).** Use the pricing calculator — [Azure Speech pricing](https://azure.microsoft.com/en-us/pricing/details/speech/)
- Custom avatar is **Limited Access**. You apply through an intake form, and use is restricted to the use cases Microsoft approves. Microsoft's Limited Access doc says eligibility is for "customers managed by Microsoft" (working with Microsoft account teams). Training starts only after a recorded consent statement from the talent has been verified (manually by Microsoft during preview) — [MS Learn: custom avatar](https://learn.microsoft.com/en-us/azure/ai-services/speech-service/text-to-speech-avatar/what-is-custom-text-to-speech-avatar); [Limited Access](https://learn.microsoft.com/en-us/azure/foundry/responsible-ai/speech-service/text-to-speech/limited-access)
- Approval time: about 1–2 weeks, per a Microsoft Q&A community answer, which is not official — [MS Q&A](https://learn.microsoft.com/en-us/answers/a/12768008)
- Data residency: Speech stores and processes data in the resource region. Voice Live is an exception, and its processing can leave the region — [Regions page](https://learn.microsoft.com/en-us/azure/ai-services/speech-service/regions)

**Google for Startups Cloud Program**
- The "Start" tier gives $2,000 in credits to startups founded in the past 2 years with a working MVP and plans to raise. The Scale/AI tiers ($200k–$350k) need verifiable pre-seed to Series A funding. Acceptance is at Google's sole discretion — [Google Cloud startup page](https://cloud.google.com/startup); [Google Cloud AI startups](https://cloud.google.com/startup/ai)
- The Veo/Gemini APIs on Vertex could be paid for with these credits (inference, not verified).

**AWS Activate**
- Founders tier: up to $5,000 for bootstrapped startups (per a third-party guide verified Aug 2026; the brief's $1,000 figure was not supported). Portfolio tier: up to $200,000 via an Activate Provider — [fin.ai comparison](https://fin.ai/learn/startup-credit-programs) (third-party, unverified on aws.amazon.com)

**NVIDIA Inception**
- Free to join; a pitch deck is required. Benefits are partner cloud credits, hardware rebates and software access. There is no fixed credit amount — [fin.ai comparison](https://fin.ai/learn/startup-credit-programs) (third-party)

**ElevenLabs Startup Grants**
- 12 months of access with 33 million credits ("over 680 hours of Conversational AI"). Eligibility: fewer than 25 employees, anywhere in the world, one grant per company. You must display an "ElevenLabs Grants" logo and link for 12 months — [ElevenLabs blog](https://elevenlabs.io/blog/elevenlabs-startup-grants-just-got-bigger-now-12-months-and-over-680-hours-of-conversational-ai-audio); [Startup grants page](https://elevenlabs.io/startup-grants)
- Review time is unclear. Third-party claims range from about a week to several weeks — [guptadeepak.com](https://guptadeepak.com/startup-offers/programs/elevenlabs-startups)
- Agencies, companies over 25 people and existing enterprise customers are rejected — [guptadeepak.com](https://guptadeepak.com/startup-offers/programs/elevenlabs-startups)

**IndiaAI Mission compute**
- The IndiaAI Compute Portal (compute.indiaai.gov.in) offers subsidised GPU access. Login is via DigiLocker, e-Pramaan or Jan Parichay, followed by a registration form and document verification. Startups need **DPIIT recognition** and MSMEs need Udyam registration. Reported rates are about ₹65–67 per GPU-hour with up to 40% subsidy. Requests under 5,000 GPU-hours are reportedly auto-approved — [CareerIndia (secondary)](https://www.careerindia.com/news/indiaai-compute-gpu-slots-2026-apply-subsidised-access-pricing-guide-011-64797.html); [Digital India press release](https://www.digitalindia.gov.in/press_release/indiaai-mission-expands-ai-ecosystem-with-affordable-compute-and-startup-support/)
- The largest subsidies go to foundation-model builders, up to 100% for selected teams — [Outlook Business](https://www.outlookbusiness.com/deeptech/artificial-intelligence/govt-offers-100-compute-subsidy-for-foundational-ai-model-development); [ThePrint](https://theprint.in/tech/indiaai-mission-9-model-builders-get-rs-1058-cr-of-govts-compute-subsidy-researchers-only-rs-10-cr/3076401/)

### Inferences
- The best free path to a realistic live avatar is to sign up for the Azure self-serve $1k offer (possible within days). Use a **standard** photo avatar or video avatar in centralindia right away, and apply for Custom Photo Avatar Limited Access in parallel. The "customers managed by Microsoft" clause may block a tiny unaffiliated team. A college incubator or accelerator in the MS Investor Network could supply a referral code and unlock the $100k track and account management.
- Vigya is an AI-generated face, not a real person. Microsoft's consent model assumes real talent: the consent audio and consent video are of the person depicted. The docs mention creating a photo avatar "from a character generated in Microsoft Foundry", which suggests synthetic characters are supported only when made in Foundry. An externally generated portrait may not meet the "eligible source image" rules. This needs checking.
- IndiaAI GPU-hours could self-host open lip-sync models (for example, open talking-head models), but that requires DPIIT recognition and engineering time. It is not a hackathon-timescale option.
- 1 minute of real-time avatar for a pilot, multiplied by students and sessions, could burn $1k quickly. Get exact rates from the calculator.

### Gaps
- Azure avatar dollar rates per minute (standard, photo, real-time vs batch) were not retrievable.
- Unverified (not researched this session; from prior knowledge, re-check): HeyGen, D-ID, Tavus, Simli and Anam startup or hackathon programs. Several have run startup credit or hackathon sponsorships, but I found no current 2026 program pages. Hugging Face (PRO/ZeroGPU and community grants), fal.ai and Replicate (occasional sign-up or hackathon credits): no current amounts found.
- MeitY Startup Hub (MSH) benefits and Bhashini API pricing (Bhashini/ULCA APIs have historically been free for registered developers) were not verified this session.
- No official AWS Activate or NVIDIA Inception page was fetched. The figures above come from a third-party comparison.
- Time to approval is undocumented for Google and AWS, and only anecdotal for Microsoft and ElevenLabs.

## 2. Pre-rendered avatar video tools with free plans (for a polished demo or pitch video)

### Takeaway
Every free tier is watermarked, and most forbid commercial use, so they suit a hackathon demo but not a pitch-deck video meant to look professional. For Hindi and Indic speech, the key feature is **uploading your own TTS audio** onto Vigya's portrait. HeyGen Free does not list audio input (Creator, $29/month, does). Hedra, Dreamina/OmniHuman, and Azure batch avatar (with Azure Indic TTS voices) are the realistic audio-driven routes. Paying for one month of a single tool (HeyGen Creator $29 or Hedra's entry tier) is the cleanest way to get watermark-free commercial output.

### Cited Findings
**HeyGen**
- Free: 3 videos per month, watermarked, up to 1 minute each, up to 3 photo avatars. Access to "Avatar 6" and Video Agent is listed. The "Audio input" feature is **unchecked for Free**. Creator is $29/month ($24/month annual) and lists up to 1080p — [HeyGen pricing (fetched 2026-11-29)](https://www.heygen.com/pricing)
- Third-party sources conflict: some say free videos can be up to 3 minutes at 720p, with "limited trial" Avatar IV. Avatar IV credit burn is about 20–31 premium credits per minute — [arcade.software](https://www.arcade.software/post/heygen-pricing); [dev.to](https://dev.to/2gelbuy/heygen-pricing-2026-all-plans-from-0-to-149mo-compared-2dff); [bigvu](https://bigvu.tv/blog/heygen-free-get-free-plan/)

**D-ID Studio**
- There is no permanent free plan. It offers a 14-day trial with about 3 minutes shared between Studio and API, with a full-screen watermark (checked 2026-11-10 by a third party). Studio Lite costs about $5.90/month for 10 minutes; sources disagree on whether Lite is watermarked — [activepieces](https://www.activepieces.com/blog/d-id-pricing-2026-every-plan-cost-and-limit); [creatify](https://creatify.ai/blog/d-id-pricing-(2026)-plans-credits-and-what-you-ll-actually-pay)

**Synthesia**
- Free "Basic" plan: 10 minutes per month, 9 stock avatars, watermarked, share-by-link only (no download). Starter is $19/month — [lilachbullock.com](https://www.lilachbullock.com/is-synthesia-free/) (third-party)
- Inference: you can't use Vigya's face (stock avatars only), so it is a poor fit.

**Hedra (Character-3)**
- Hedra's plans page lists Free with "No commercial use". Free credits conflict: 300 per month on the plans page, versus 100 one-time or about 400 elsewhere. Free output is watermarked, and paid tiers remove the watermark and add commercial rights. Character-3 costs about 6 credits per second at 720p, so the free allowance gives roughly 15–50 seconds. Sources also disagree on the entry paid price ($10 Lite vs $15 vs $20) — [Hedra plans](https://www.hedra.com/plans); [fluxnote review](https://fluxnote.io/guides/hedra-ai-review); [activepieces](https://www.activepieces.com/blog/hedra-pricing-2026-plans-credits-and-cost-per-video)
- Hedra is audio-driven: it animates an uploaded image to match uploaded audio, so it is language-agnostic. This is widely documented, though the exact 2026 upload limits were not verified.

**Dreamina (CapCut) / OmniHuman 1.5**
- Its "AI Avatar" feature animates an uploaded photo plus audio. Free daily credits need no card. One Dreamina-authored test said a free account produced only a clip of about 3.25 seconds — [Dreamina AI avatar/OmniHuman](https://dreamina.capcut.com/resource/omnihuman-ai); [Dreamina free lip-sync tools](https://dreamina.capcut.com/ai-video/free-ai-lip-sync-tools)
- BytePlus sells OmniHuman as an API — [BytePlus OmniHuman](https://www.byteplus.com/zh-CN/product/OmniHuman)

**Vidnoz / Akool / Kling / Runway**
- Vidnoz free: about 16 seconds of output per day, with a logo on every frame (a single blog source) — [culturaldaily](https://www.culturaldaily.com/free-vidnoz-alternative-ai-video-tools-that-skip-the-watermark/)
- Akool: one blog claims free watermark-free short exports with custom avatars. This is unverified, and the pricing page was not confirmed — [akool.com/pricing](https://akool.com/pricing)
- Kling: sources conflict. One says 66 free credits per month; another says the free plan has no monthly credits and that 1080p, watermark removal and commercial use are paid features — [vmake](https://vmake.ai/blog/kling-ai-vs-runway-ai-claiming-free-credits-effectively); [Dreamina comparison](https://dreamina.capcut.com/ai-video/free-ai-video-generators-recurring-credits-vs-trials-2026)
- Runway: the free plan is 125 one-time credits, and all free video is watermarked. Act-Two availability on Free was not confirmed — [coverr](https://coverr.co/blog/free-ai-video-credits-2026-coverr-vs-runway-vs-pollo)

**Azure batch avatar (pre-rendered)**
- The batch synthesis API renders 1080p or 4K MP4/WebM, including VP9 with an alpha channel for compositing over UI screenshots. It is driven by Azure TTS, including Indic voices, and is available in centralindia — [MS Learn overview](https://learn.microsoft.com/en-us/azure/ai-services/speech-service/text-to-speech-avatar/what-is-text-to-speech-avatar)

### Inferences
- For the hackathon demo, use Hedra or Dreamina free credits with Vigya's portrait and the existing Hindi TTS audio. Expect watermarks and a few seconds to tens of seconds of footage, so render only the hero clips.
- For the pitch-deck video, one month of HeyGen Creator ($29, audio input, no watermark) or Hedra's entry tier is the cheapest path to commercial-rights, watermark-free output. Alternatively, use Azure batch avatar billed against the $1k credit, with a standard avatar, since a custom photo avatar needs approval.
- Lip-sync quality on Hindi and Dravidian-language audio is largely language-agnostic for audio-driven models, but test it. Retroflex consonants and fast speech may expose artifacts.

### Gaps
- Not researched or verified this session: Captions (Mirage), Google Veo 3.x / Flow (free AI Pro trial credits; Veo generates its own speech and does not lip-sync to uploaded audio — prior knowledge, unverified), and fal.ai hosted lip-sync models (for example, OmniHuman, Kling lip-sync, MuseTalk/LatentSync-type endpoints, billed per second; current free credits unknown). Also not verified: Kling lip-sync free usage and Runway Act-Two on Free.
- Commercial-use terms of the HeyGen Free and Dreamina free tiers were not confirmed from their ToS.
- Whether HeyGen's free photo avatar accepts an AI-generated face, and its likeness-consent checks, was not confirmed.

## 3. Compliance (DPDP for minors, vendor data sharing, AI disclosure, synthetic face)

### Takeaway
The DPDP Rules 2025 (notified November 2025) require verifiable parental consent for under-18s. Most fiduciary obligations, including Rule 10 on children, take effect about 18 months after notification (around May 2027). A pilot now should still be designed to that standard. Most JEE/NEET aspirants are 16–17, so they are children under the Act. The education exemption is narrow and probably does not cover commercial edtech. The IT Amendment Rules 2026 (in force since 20 February 2026) require labelling of "synthetically generated information", which supports clearly labelling Vigya as AI.

### Cited Findings
- The DPDP Rules 2025 were notified in November 2025. Section 9 read with Rule 10 requires verifiable parental consent, which means reliably identifying an adult as the parent, for example through identity or age verification or DigiLocker-type tokens. A checkbox is not enough — [LiveLaw](https://www.livelaw.in/amp/top-stories/digital-personal-data-protection-rules-2025-notified-309928); [LiveLaw edtech analysis](https://www.livelaw.in/articles/dpdp-child-data-rules-demand-edtech-platforms-555317); [Rule 10 text](https://dpdpa.com/dpdparules/rule10.html)
- Most obligations (verifiable consent, security safeguards, breach notice, children's processing restrictions) take effect after 18 months; DSCI dates Rule 10 to 13 May 2027 — [DSCI insight brief](https://www.dsci.in/files/content/knowledge-centre/2025/Insight-Brief-on-DPDP-Rules.pdf)
- Schedule 4 gives educational institutions a limited exemption from consent and tracking rules. Prevailing commentary says it covers conventional institutions, not commercial edtech — [Chambers](https://chambers.com/articles/schools-coaching-centres-platforms-processing-children-s-data-are-you-compliant); [ORF](https://www.orfonline.org/expert-speak/dpdp-rules-and-the-future-of-child-data-safety)
- The Act bars tracking, behavioural monitoring and targeted advertising directed at children (Section 9(3)), per general commentary — [Tsaaro](https://tsaaro.com/blogs/teaching-in-the-age-of-dpdpa-when-child-safety-becomes-edtech%E2%80%99s-competitive-advantage)
- IT (Intermediary Guidelines and Digital Media Ethics Code) Amendment Rules 2026 were notified on 10 February 2026 and took effect on 20 February 2026. They define "synthetically generated information" (SGI) and require prominent labels or metadata. Intermediaries offering SGI-creation tools need user declarations and technical verification. Sources differ on whether the strictest duties apply only to significant social media intermediaries — [Business Today](https://www.businesstoday.in/technology/story/govt-tightens-rules-on-ai-generated-content-mandates-labels-and-faster-takedowns-515505-2026-02-10); [SCC Online](https://www.scconline.com/blog/post/2026/02/12/it-rules-2026-ai-and-intermediary-compliance/); [DSCI](https://www.dsci.in/resource/content/it-amendment-rules-2026)
- Azure Speech data stays in the resource region (for example, centralindia), except under Voice Live — [MS Learn regions](https://learn.microsoft.com/en-us/azure/ai-services/speech-service/regions)
- Microsoft requires a recorded consent statement from the avatar talent and a talent disclosure for custom avatars and voices — [MS custom avatar](https://learn.microsoft.com/en-us/azure/ai-services/speech-service/text-to-speech-avatar/what-is-custom-text-to-speech-avatar); [Disclosure for voice and avatar talent](https://learn.microsoft.com/en-us/azure/foundry/responsible-ai/speech-service/text-to-speech/disclosure-voice-talent)

### Inferences
- The avatar should only ever render *Vigya's* face from tutor-generated text or audio. Never send student audio, video or likeness to avatar vendors. In the pre-rendered workflow, only the team's script and TTS audio leave the system, which avoids most minor-data exposure. For live use, send only tutor output text or audio to the avatar API. Student speech-to-text should go to a vendor under a data processing agreement, ideally India-region (Azure centralindia).
- For the pilot, collect verifiable parental consent now (DigiLocker or other ID check of the parent), even though Rule 10 enforcement starts around May 2027. Investors, schools and coaching partners will ask about it.
- Disclose prominently in the UI and in the demo or pitch video that "Vigya is an AI tutor; her face and voice are AI-generated". This aligns with the SGI labelling rules and with vendor ToS. Keep provenance records showing the portrait is fully synthetic and not modelled on a real person. If it ever resembles a real person or is based on a model's photo, obtain written likeness consent. Microsoft's custom avatar flow assumes a real, consenting talent, so a synthetic persona may need a different path, such as a Foundry-generated character.
- Free tiers of consumer tools (HeyGen, Hedra, Dreamina) typically grant vendors broad rights over uploads. Use them only with Vigya's synthetic assets and scripted audio, never real student content.

### Gaps
- Schedule 4 conditions were not retrieved verbatim, and whether a coaching or edtech company qualifies remains unresolved; this needs legal advice.
- The exact applicability of the IT Rules 2026 SGI obligations to a non-intermediary edtech app was not determined from the Gazette text.
- Vendor ToS clauses on uploaded likeness, minors and data training (HeyGen, Hedra, ByteDance/Dreamina) were not reviewed. Dreamina/CapCut's ByteDance ownership may raise data-transfer concerns for Indian institutional partners; this is unverified.
