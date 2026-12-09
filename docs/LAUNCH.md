# Launch: the demo, what to integrate, and what the UI research says

Written 9 December 2026 for the co-founder demo and the tutor pilot launch. Prices are list prices found on public pages
that day: they are not quotes, and several sources disagreed (noted). GST (18%) is extra everywhere.

## 1. The demo (tomorrow)

**Run it on a laptop, not on the live site.** The demo needs a tutor and students with a week of activity. The owner's
rule forbids test data in the production or preview database, and the tutor pilot is not merged to `main` yet.

```bash
npm install
npm run demo
```

The command starts everything on the laptop: a stand-in AI with prepared answers from Sharma Sir's real JEE notes, so no
keys and no internet are needed, and the app in memory. It then seeds "Sharma Sir", a fictional tutor, with:
- 45 note cards;
- five students and ten questions;
- two answers waiting for him and two homework tasks.

It prints three links: the student link with its batch code, the tutor link and `/admin` (token `demo`). Everything
disappears when you stop it with Ctrl+C. His photo (`scripts/demo/sharma-sir.jpg`) is an AI-generated person who does not exist, made on 9 December 2026
with the free Pollinations image service (the same one `scripts/house-teachers/photos.py` uses; check its model's
licence before any commercial use). Use `--photo me.jpg --consent` to give the tutor your own face, or `--no-photo`.

**Click path (about 4 minutes).** Use two windows side by side, phone-sized (DevTools, iPhone 12 Pro).

| # | Window | Do | Point to |
|---|---|---|---|
| 1 | Student | Open the student link, type the batch code, "Ask by typing or photo", name, start | "AI replica of Sharma Sir"; batch-only |
| 2 | Student | Ask *A ball is thrown at 20 m/s at 30 degrees. Find the range.* | A hint, not the answer; green "From Sharma Sir's notes" |
| 3 | Student | Tap "Show me the full answer" | Full working, R ≈ 34.6 m |
| 4 | Student | Ask *Sir, which chapters are in Friday's test?* | "Your question is with Sharma Sir" |
| 5 | Tutor | Open the tutor link | Red "students are waiting" banner, the held answer with the chat before it |
| 6 | Tutor | "Correct, then send", type a reply, send | "Your words were sent to student …" |
| 7 | Student | Go to Home | "Sharma Sir replied" card |
| 8 | Tutor | Scroll: Your students, checks this week, top topics, homework, parent note → "This week so far" → हिन्दी | Anonymous students; the note is about the batch only |
| 8b | Tutor | "Teach what your AI missed": Answer the Carnot question (asked twice), Teach my AI | It leaves the list; "Your AI learned 1 note" |
| 9 | Owner | `/admin`, token `demo` | Cost per active student, signals CSV, plan and trial per tutor |

**Questions with prepared answers:**
- projectile range, and "why 45°";
- a dropped stone and a thrown one: which lands first;
- river-boat;
- the Atwood machine;
- maximum height (in Hindi);
- a Carnot engine;
- "which chapters are in the test".

Anything else gets a polite "which chapter is this from?". With real keys in `.env.local`, plain `npm run dev` uses the
real model instead.

**The videos.** `brag-output/explainer.mp4` (62 s, 1080p) is an illustrated walk through the whole teacher and student
flow, for someone who has never seen the app. `brag-output/brag.mp4` (27 s, 1080p) shows both journeys from the real
screens of this demo. Both, with the strategy notes, are on the launch page `brag-output/hub/index.html`. The poster
is `brag-output/brag.jpg` and a post is in `brag-output/share-copy.txt`.

**Known rough edges.**
- **A logistics question can look like it came from the notes.** "Sir, when is the next class?" shares common words
  with the notes, so it is answered as "from Sharma Sir's notes" instead of waiting for him. Fix after the demo: the
  notes and card search need a stricter bar for questions about class logistics.
- **The voice call needs speech keys.** Locally the browser's own voice is used. Demo text and photo locally; show
  voice on the live site, where the keys are set.

## 2. What to integrate

### Already integrated (keys set on Vercel production)

| What | Vendor | Cost today |
|---|---|---|
| Chat model `gpt-oss-120b` and photo model | Groq | Free tier |
| Speech in and out | Gnani (free credits); Groq Whisper for Hindi, Hinglish and English | Free |
| Backup AI provider | Sarvam | Paid credits, used only on failure |
| Database | Neon Postgres | Free tier |
| Error tracking | Sentry | Free tier |
| Hosting | Vercel | Hobby/Pro as now |
| Hosted talking avatar | Simli | Paid, production only, capped per student |

### Needed before real students. Free or open source

| # | What | Why it blocks launch | How | Cost |
|---|---|---|---|---|
| 1 | **`AUTH_SECRET`** | Not set on production: phone sign-in is refused without it. Parental consent needs sign-in | Owner sets a random 32+ character value in Vercel | Free |
| 2 | **Shared rate limits** (`UPSTASH_REDIS_REST_URL`, `_TOKEN`) | Each server counts on its own; readiness fails this check on a deployment | Upstash Redis | Free: 500K commands/month, 256 MB; then $0.20 per 100K |
| 3 | **`NEXT_PUBLIC_GRIEVANCE_CONTACT`** | Shown in the parent consent notice; required before public launch (DPDP) | An email or phone you answer | Free |
| 4 | **Merge the tutor pilot branch** | The tutor approval, parent note, cost meter and this demo kit are on `claude/tutor-pilot-sprint` only | Owner says "merge" | Free |
| 5 | **Sentry source maps** (`SENTRY_AUTH_TOKEN`) | Stack traces show built code, not ours | Sentry auth token in Vercel | Free |
| 6 | **Uptime check** | Nobody is told when the site is down | UptimeRobot or Better Stack free plan, on `/api/health` | Free |
| 7 | **Streaming speech relay** (`VOICE_RELAY_URL`) | Optional: faster voice turns | The relay in the repo on a free host | Free tier |

### Needed for launch. Paid (later, in this order)

| # | What | Why | Vendor and list price | Cost at the pilot (200 active students) |
|---|---|---|---|---|
| 1 | **SMS login codes** | Without them production cannot send codes, so no sign-in and no parental consent. Also needs DLT registration of the sender and template (about a week) | MSG91: about Rs 0.15–0.25 per OTP by volume (third-party figures; MSG91's own card is "per rate card") | About Rs 100–150 a month at 3 logins per student |
| 2 | **Chat model beyond the free tier** | Groq free is about 200K tokens a day on this model, which is below the pilot's use | Groq Developer: $0.15–0.33 per 1M input, $0.60–0.71 output (sources disagree; one reports a 1 Dec rise) | Our measured prompt × 60 questions: about Rs 4 per student a month at list prices (`docs/VENDOR-QUOTES.md`) |
| 3 | **Indian-language speech at volume** | Gnani's free credits run out | Gnani (price on request) or Sarvam Bulbul (about Rs 1–3 per 1,000 characters) | The biggest cost: about Rs 16 of the Rs 21 per student, capped to Rs 12 with `VOICE_CAP_CHARS=4000` |
| 4 | **Payments** | UPI by hand for the pilot (decision); automate later | Razorpay: 2% platform fee on UPI + GST (a 90-day 0% offer for new merchants); Subscriptions fee unclear (0.9% or none: confirm) | Rs 20–30 on a Rs 999 tutor plan |
| 5 | **WhatsApp** | The parent note and homework reminders sent by the platform, not copied by the tutor | WhatsApp Business API through a BSP (Gupshup, Interakt, AiSensy); per-message fees by template type | Later: today the tutor shares by hand, which is free |
| 6 | **Tutor's cloned voice, video avatar** | Stopped until 15 January | ElevenLabs / Sarvam voice; Simli, HeyGen | Not before 15 January |

The cost per active student at list prices is **Rs 21.05**, or **Rs 16.85** with the speech cap. Both are worked out in
`docs/VENDOR-QUOTES.md`, and `/admin` shows the measured number once real students use it.

## 3. What the UI research says (public sources)

| Finding | Source | What we do |
|---|---|---|
| Students drop a tutor that only withholds answers. In an 18-school trial of Khanmigo, the median student used it on a third of practice days, and many tried to talk it into giving the answer | [Chalkbeat](https://www.chalkbeat.org/2026/08/25/ai-tutoring-students-khanmigo-khan-academy-engagement-study/), [NBER paper](https://www.nber.org/papers/w35620), [Hechinger](https://hechingerreport.org/proof-points-khanmigo-math-ai-tutor/) | Keep hints first, but the full answer is one visible tap ("Show me the full answer"), never an argument. Concept questions are answered in full |
| Help in the moment works better than a tab the student must open | [Khan Academy blog](https://blog.khanacademy.org/?p=21314) | Homework on the home screen; the tutor's reply lands on home; next: open the chat from a homework item |
| Indian users on budget Androids weigh speed, storage and data cost above everything | [Nielsen Norman Group, India](https://www.nngroup.com/articles/mobile-behavior-india/) | Keep the PWA small (no app install); text first; voice-only low-bandwidth mode stays; photos are downscaled to 1024 px before upload |
| Fewer than 30% of underserved students use any edtech: devices, data, price | [Dell Foundation](https://www.dell.org/ideas/boosting-the-impact-of-edtech-india) | Reach through the tutor the family already pays; the tutor's link and batch code, not app-store discovery |
| Indian doubt apps share one pattern: camera first, then a step-by-step answer in a chat thread, some with an expert behind it | [SATHEE (IIT Kanpur)](https://sathee.iitk.ac.in/doubt-clearing), app store listings | Our "Ask from a photo" sits next to "Ask by typing"; our expert behind it is the student's own tutor, which is the difference to show |
| Coaching apps (Classplus, Teachmint) give tutors batches, notes and attendance, with separate tutor, student and parent modes | [YourStory](https://yourstory.com/2018/01/classplus-aims-simplify-tutoring-give-students-new-age-classroom-experience), [GetApp](https://www.getapp.com/education-childcare-software/a/class-plus/) | Tutors expect batch codes and a parent view: we have both. Do not build attendance or fees: they already have tools for that |

Earlier, deeper research: `docs/UI-UX-RESEARCH.md` (first-minute defects, the notebook look, one big call button,
WhatsApp-speed tutor setup) and `docs/PRODUCT-RESEARCH.md`.

**UI changes this points to, in order:**
1. A clear "from your tutor's notes" or "your tutor will check" line under every answer (done). Most important: it is
   what no other doubt app has.
2. The tutor's reply as a notification, not only a home card. Web push is free; the PWA has a service worker.
3. Homework items that open the chat on that homework ("Ask about Q4").
4. A tutor home built around one number, "students waiting", with the inbox as the first screen and settings lower
   (half done: the banner and the inbox above access).
5. Parent view: the weekly note as a link the parent opens, not only a WhatsApp text.
