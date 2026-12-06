# Finale live demo: 3 minutes (13 Dec 2026)

One presenter on the laptop (projected), one phone as "the student" mirrored or held to the mic. Practise it 5 times
with a timer. Every line below has been run on the real app; if a step fails on stage, skip to the next one and say
what should have happened. Do not debug on stage.

## Before you walk on (T-30 min)

- [ ] Production is on the latest `main`; `/api/config` loads.
- [ ] Sharma Sir exists on production (`node scripts/demo-teacher/create.mjs --photo <your photo>`), his manage link is
      open in a laptop tab, and you have set one homework ("HC Verma ch. 6, Q1-10").
- [ ] Phone: Sharma Sir selected, onboarding done, mic allowed, volume up, Do Not Disturb on. Do 2 warm-up questions
      in the green room (wakes the servers and fills the caches).
- [ ] Phone hotspot ready as backup Wi-Fi. The backup video is on the laptop desktop, not only online.

## The 3 minutes

| Time | Do | Say |
| --- | --- | --- |
| 0:00-0:20 | Slide 2 (the problem) | "A good private tutor can't scale beyond their hours. Their students get stuck at 10 pm, and the doubt waits for next week. We let the tutor create an AI replica of themselves that students can call." |
| 0:20-1:10 | Phone: tap **Talk to Sharma Sir**. Ask: *"Sir, river-boat mein shortest time kaise nikalte hain?"* While he answers, interrupt: *"Ek second, aur shortest path ke liye?"* | "Hinglish in, Hinglish out. I interrupted, and he stopped and took the new question, like a real tutor." Point at the screen: **"From Sharma Sir's notes: Relative motion and river-boat (p. 3)"** and the **reply-time chip** (say the real number). |
| 1:10-1:35 | Ask: *"Kal ke test mein kya aayega?"* | "This isn't in his notes, so it doesn't make something up: 'I'll check this with Sharma Sir.' That question goes to his dashboard." |
| 1:35-1:50 | Ask one line in Tamil (or Bengali): *"Friction na enna?"* | "Same call, no setting changed: he follows the student's language." |
| 1:50-2:30 | Laptop: Sharma Sir's dashboard (refreshes every 20 s) | "What the teacher sees: each student's session, where they're stuck, the question it couldn't answer with an 'Add a note' button, and any answer a student reported. Homework he set shows on the student's phone, and the AI asks about it once." |
| 2:30-2:50 | Laptop: `/teach/new`, scroll the steps | "Setting this up takes under 5 minutes: photo, a voice, three consent ticks (likeness, voice, AI disclosure), a PDF of notes, or a minute of explaining a topic out loud, which we transcribe into notes." |
| 2:50-3:00 | Slide 4 (business) | "Tutors pay Rs 99 per active student a month. India runs on voice, so should its tutors." |

## If something fails

- **Network dies:** switch to the hotspot. If it's still down after 10 seconds, play the backup video from the matching
  timestamp. Last resort: `/live?demo=1`, a scripted call that needs no network.
- **He mishears:** say "noisy room" and ask again once, slower. Then switch to typing the same question in chat.
  Citations show there too.
- **Slow reply (over 3 s):** keep talking over it: "the first reply in a cold room is the slowest; this is the
  production deployment, not a recording."

## Recording the backup video (do this by 11 Dec)

1. Real Android phone, screen recording with the mic on (Settings > Screen recorder > Media + mic), Sharma Sir on the
   production URL. Quiet room.
2. Record the 0:20-1:50 call segment three times and keep the best take. Don't edit out the reply delay: judges trust a
   real pause more than a cut.
3. Record the laptop part (dashboard + `/teach/new`) with any screen recorder at 1080p.
4. Join them (YouTube Studio editor or CapCut), add English captions for the Hinglish and Tamil lines, then export
   MP4. Keep it **on the laptop** and also upload it Unlisted.

## Real-user signal (the judges will ask)

Before 12 Dec, get 3-5 real tutors or students to try it, using their own link. Note down for each: who (role, city),
what they asked, and one sentence they said. Put **one** quote and **one** number on slide 5 (for example "4 tutors
tried it; 37 questions from 11 students; 62% not in English"). If you have fewer, say the real number. Never round
up test usage into "users".
