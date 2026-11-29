# Demo video: script and shot list (aim for 2:45, limit 3:00)

Record on a phone-sized browser window (Chrome DevTools device mode, or a real Android phone with screen recording) with real keys set, so viewers hear the real Gnani voice. Use a quiet room, then show one noisy take on purpose. Upload to YouTube as **Unlisted** or **Public** (not Private).

| Time | On screen | Say (voice-over, or live) |
| --- | --- | --- |
| 0:00–0:15 | Home screen, Vigya's face | "38 lakh students sit JEE and NEET every year. Most of them think in Hindi, Tamil or Hinglish, but the help they get is English and typed. This is Vigya, a tutor you just talk to." |
| 0:15–0:55 | Tap **Live call**. Ask in Hinglish: *"Projectile ka range maximum kab hota hai?"* Pause mid-sentence for a second, then finish it | Let the call run. Point out three things: she waits through the pause (semantic turn-taking), the live captions, and that she answers in Hinglish because that's what the student spoke. |
| 0:55–1:20 | While she is speaking, interrupt: *"Ek second, 45 degree kyun?"* | "You can interrupt her, like a real tutor." |
| 1:20–1:45 | Switch to Tamil or Bengali in the same call: ask a chemistry doubt | "No settings change. She follows the student's language from one turn to the next." |
| 1:45–2:05 | Open the chat transcript: KaTeX working, the check question at the end | "The working is on screen. She ends with a question to check the student understood." |
| 2:05–2:20 | **Practice** tab: a NEET previous-year question, Check, session score | "1,800 practice questions, including real JEE and NEET papers, and 231 expert notes she retrieves from." |
| 2:20–2:35 | Optional: Wispr Flow dictating a typed doubt into the chat box | "Students who prefer typing can dictate with Wispr Flow in any app." |
| 2:35–2:50 | Terminal: `docker compose up --build`, then localhost:3000 with the "API key not set" banner | "Open source. One command to run it, no keys needed. Every paid service has a fallback." |
| 2:50–3:00 | Home screen with the GitHub URL as text | "Vigya. India runs on voice, so should its tutors." |

Tips: keep each take short and cut the dead air in editing (YouTube Studio's editor is enough). Show captions so judges can follow the Hindi and Tamil.

# Submission checklist (deadline 30 Nov, 11:59 pm, one submission only)

- [ ] Repo public (Settings → General → Danger Zone → Change visibility), only **after** the secret scan below
- [ ] Default branch set to the one that contains Dockerfile + docker-compose.yml
- [ ] Fresh clone → `docker compose up --build` → http://localhost:3000 works with no `.env`
- [ ] YouTube link (Unlisted or Public, 3:00 or less) opens while logged out
- [ ] `docs/pitch/Vigya-pitch-deck.pdf` uploaded (its text is selectable)
- [ ] Optional live link: the hackathon Vercel deployment (no pilot gate)
