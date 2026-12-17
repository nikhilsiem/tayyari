# Beta and demand-validation playbook

Goal: find out, in 30 days and for ₹0 in ads, whether parents and 18+ students will pay for Vigya.
The funnel: **channel post → `/beta?src=<channel>` → signup with a price chosen → ₹99 refundable founder deposit → invite code on `/join`.**
Results per channel appear in `/admin` → *Beta waitlist*.

## 1. Accounts to create or connect

**Connect to Claude** (claude.ai → Settings → Connectors), so it can act and not only draft:
| Account | Why | Status in this session |
|---|---|---|
| Vercel | deploy, set env vars, Web Analytics | connected |
| Neon | read waitlist numbers, run SQL | connected |
| Slack (optional) | a #beta channel where Claude posts the daily signup summary | connected |
| Gmail / Google Drive | draft outreach emails to teachers and coaching centres; keep the outreach tracker sheet | connect if wanted |
| Canva | make Instagram/YouTube thumbnails and posters | needs sign-in in connector settings |

**Create yourself** (Claude cannot sign up or post on these; it drafts, you post):
| Account | Use |
|---|---|
| Razorpay (Payment Page) | ₹99 refundable founder deposit. Put its URL in `NEXT_PUBLIC_PREORDER_URL`. Needs KYC; allow a few days. |
| WhatsApp Business app (separate number) | invites, beta group, parent queries; WhatsApp Channel "Tayyari – Vigya" |
| Instagram + YouTube (`@tayyari.vigya` or similar) | 30–60 s demos of real doubts in Hinglish/Tamil/Telugu (Reels and Shorts) |
| Telegram channel + group | JEE/NEET students live on Telegram; daily "doubt of the day" |
| Reddit account (aged, with some genuine comments first) | r/JEENEETards, r/JEE, r/NEET, r/Indian_Academia, r/developersIndia (build story) |
| X and LinkedIn (founder profile) | build-in-public posts, edtech press and investors |
| Google Search Console + Bing Webmaster | submit the sitemap and watch search queries |
| Product Hunt, Indie Hackers | founder/press audience, not students; save for week 3 |
| A support email on your domain (e.g. hello@…) | grievance contact for `/privacy` (DPDP) and for outreach |

## 2. Make the app ready for beta users (checklist)

Must before sharing the link:
- [ ] Custom domain on Vercel (e.g. tayyari.in or vigya.app). Set `NEXT_PUBLIC_SITE_URL` to it.
- [ ] Deploy this branch; open `/beta`, submit a test signup, see it in `/admin`. The `beta_waitlist` table creates itself on the first signup.
- [ ] Razorpay Payment Page for ₹99 ("Founder deposit, fully refundable, adjusts against ₹999/year"); set `NEXT_PUBLIC_PREORDER_URL`; redeploy (build-time variable).
- [ ] Fill the grievance contact on `/privacy` (currently "to be added").
- [ ] Keep `PILOT_MODE=1` so cost stays capped; invite waitlist people in waves of 20–50 with codes (`docs/PILOT.md`). Check Groq/Gnani quotas: about 1,000 Groq requests/day are shared by everyone.
- [ ] Turn on Vercel Web Analytics (cookieless, no third-party trackers: fine for a site minors can reach).
- [ ] Record 3 screen captures of real doubts solved (one Hinglish physics numerical, one Tamil chemistry, one Hindi NEET biology). They are the main marketing asset.
- [ ] Have a teacher check those 3 answers before posting.

Before paid launch (not needed to validate): verifiable parental consent (DigiLocker/OTP) for under-18 accounts, subject-expert review of `content/`, low-end Android testing, UPI AutoPay.

## 3. Channels and their tracking tags

| Channel | Who | `src` tag | Effort | Expected |
|---|---|---|---|---|
| Reddit r/JEENEETards, r/JEE, r/NEET | students 16–19, droppers | `reddit-<sub>` | low | high for students, low for parents |
| Telegram JEE/NEET groups (via admins) | students | `tg-<group>` | medium | high volume |
| YouTube Shorts / Instagram Reels demos | students + parents | `yt-short`, `ig-reel` | medium | compounding |
| Education YouTubers (10k–200k subs, regional language) | students | `yt-<creator>` | high | highest per post |
| Coaching centres and school teachers (your city first) | parents via teacher | `coach-<name>` | high | best for paid intent |
| Parent WhatsApp groups (school class groups via a parent you know) | parents | `wa-parents` | low | best for paid intent |
| LinkedIn / X build-in-public | founders, edtech, press | `li`, `x` | low | credibility, press |
| Product Hunt / Indie Hackers | tech audience | `ph`, `ih` | low | backlinks |
| SEO comparison pages + free tool | searchers | `seo-<page>`, `tool-<name>` | high, slow | months |

Under-18 rule: post to student communities to drive **"send this to your parent"** forwarding (the page does that); never collect minors' details.

## 4. 14-day plan

| Day | Do | Claude prompt to use |
|---|---|---|
| 1 | Domain, deploy, Razorpay page, test `/beta` end to end | "Use Vercel to deploy branch … and set NEXT_PUBLIC_SITE_URL" |
| 2 | Record the 3 demo videos | — |
| 3 | Post the build story on LinkedIn and X; post in r/developersIndia | "/social write a LinkedIn build-in-public post for Tayyari" |
| 4 | Reddit r/JEENEETards demo post (§5) | "/tayyari-growth Reddit post for r/JEE showing the Tamil demo" |
| 5–7 | DM 20 Telegram admins and 20 regional-language edu YouTubers | "/tayyari-growth outreach to <creator>, here is their latest video: …" |
| 5–7 | Visit or call 10 local coaching centres; give each 20 free codes | "/co-marketing one-page offer for coaching centres" |
| 8 | Reels/Shorts: one demo a day from here on | "/social 7 Reels scripts from these 3 demos" |
| 9 | Free tool spec: JEE/NEET marks→rank predictor | "/free-tools spec a rank predictor that links to /beta" |
| 10 | First invite wave (20–50 people, codes by WhatsApp) | — |
| 11 | Read `/admin`: which `src` has the most "would pay" and deposits | "/analytics read the waitlist from Neon and tell me which channel to double" |
| 12–13 | Double the best two channels, drop the worst | — |
| 14 | Decide against the bar: ≥ 40% paid-price choices, ≥ 3% deposits | "/pricing given these answers, which price do we launch at?" |

## 5. Ready-to-post first drafts (edit before posting; screen recording attached to each)

**Reddit, r/JEENEETards** (title: *I built a free AI that explains doubts by voice in Hinglish. Roast it before I launch*)
> Dropper-year me would have killed for this, so I built it. You ask a doubt out loud (Hinglish, Tamil, Telugu, Bengali, Marathi, Kannada or English) or snap a photo, and "Vigya" explains it step by step with proper working on screen. Video: a rotational mechanics PYQ solved in Hinglish.
> It is free in beta. I want brutal feedback: where does it go wrong? Which chapter should I test next?
> Link: …/beta?src=reddit-jeeneetards (if you're under 18 it asks you to send it to a parent; that's on purpose, data law).

**WhatsApp, to a parent group** (via a parent you know)
> Namaste 🙏 We are a small team building *Tayyari*: an AI teacher, Vigya, who explains Class 9–12, JEE and NEET doubts by voice in Hindi and 6 other Indian languages, any time of night. No ads, no sales calls. Free beta for a few families; parents sign up here: …/beta?src=wa-parents

**Outreach to an education YouTuber** (≤ 90 words)
> Hi <name>, your video on <specific topic> was the clearest explanation of <concept> I've found; my test students replayed it twice. I'm building Vigya, a voice tutor that clears doubts in <their language>. I'd like to give your viewers 200 free beta passes and a formula sheet with your name on it. No payment asked either way. Want a 2-minute demo? <link>?src=yt-<name>

**Coaching centre one-liner**
> Your students get a teacher-like voice tutor for doubts between your classes, in their language. Free for your batch during the beta, and you see which chapters they ask about most.

## 6. Skills installed in this repo

- 53 skills from `coreyhaines31/marketingskills` in `.agents/skills/` (linked into `.claude/skills/`), pinned in `skills-lock.json`. Most useful here: `product-marketing`, `launch`, `social`, `copywriting`, `free-tools`, `programmatic-seo`, `competitors`, `referrals`, `co-marketing`, `influencer-marketing`, `community-marketing`, `pricing`, `analytics`, `cro`.
- `tayyari-growth` (`.claude/skills/tayyari-growth/`): Tayyari's routing and child-safety rules; load it first.
- Shared context: `.agents/product-marketing.md` (fill in the TODOs).
- Update the pack: `npx skills update`.
