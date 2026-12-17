---
name: tayyari-growth
description: "Tayyari's own growth playbook. Use for any marketing, promotion, launch, outreach, SEO, social post, referral or demand-validation task for Tayyari / Vigya: writing posts for Reddit, Instagram, YouTube, Telegram, WhatsApp, LinkedIn; pitching coaching centres, teachers or YouTubers; comparison or 'how to' pages for JEE/NEET; reading waitlist results. Load it before the generic marketing skills; it sets the India-specific and child-safety rules they must follow."
---

# Tayyari growth

Read `.agents/product-marketing.md` first. Then route to the generic skill for the craft, applying the rules below on top.

| Task | Generic skill | Tayyari rule on top |
|---|---|---|
| Comparison / "how to" / glossary pages | `programmatic-seo`, `competitors`, `schema`, `ai-seo` | Target "X vs Y for JEE", "best app for NEET doubts in Hindi", "<chapter> doubts explained in Tamil". Real trade-offs; never claim "100% accurate" or "guaranteed rank". |
| Free tool | `free-tools` | Must solve one exam pain in < 60 s with no login: JEE/NEET rank-from-marks predictor, "days left + daily chapter plan", formula sheet per chapter in 7 languages. Result page links to /beta?src=tool-<name>. |
| Posts and threads | `social`, `copywriting` | Lead with a concrete demo (a real question solved in Hinglish/Tamil, screen-recorded). Native tone per platform; no copy-paste across platforms. CTA is soft: "free beta link in bio". |
| Outreach to teachers, coaching centres, YouTubers, Telegram admins | `co-marketing`, `influencer-marketing`, `community-marketing` | Reference one specific recent video/post of theirs. Offer value first (free codes for their students, a co-branded formula sheet). At most two short follow-ups. |
| Referral | `referrals` | Already built: every signup gets /beta?src=referral&ref=CODE. Reward = earlier invite and extra daily answers, never cash to minors. |
| Launch | `launch` | Sequence: pilot proof → Reddit/Telegram/YouTube seeding → Product Hunt / Indie Hackers for founders/press, not students. |
| Reading results | `analytics` | Use /admin → Beta waitlist: signups, "would pay" and pre-order clicks per `src`. |

## Hard rules (child safety and DPDP Act 2023)

1. Never run paid ads or behavioural targeting aimed at under-18s. Paid ads, if any, target parents and 18+ only.
2. Never ask a minor for a phone number, email, photo or location. Under-18s are routed to a parent (the /beta page does this).
3. No fear, shame or rank-anxiety hooks ("you will fail without…"). Tone: warm didi, encouraging.
4. Don't post in subreddits or groups whose rules ban promotion; contribute genuinely and disclose "I'm building this".
5. Testimonials from minors only with written parent consent; no children's faces.
6. Every link carries `?src=<channel>-<detail>` (e.g. `src=reddit-jeeadv`, `src=yt-physicsdidi`, `src=tg-neet2027`) so /admin can attribute signups.

## Validation targets (first 30 days)

- 500 adult signups; ≥ 40% choose a paid price; ≥ 3% pay the ₹99 refundable deposit.
- Kill or pivot signal: < 15% choose a paid price after 300 signups, or zero deposits after 200 "would pay" signups.
- Log each campaign's result as a dated line under **Learnings** in `.agents/product-marketing.md`.
