# Pilot runbook (about 30 students)

## What is switched on
- **Access codes.** With `PILOT_MODE=1`, the paid routes (chat, speech, avatar, feedback) need a signed cookie. A student gets it by typing their code on `/join` once (valid 120 days). Codes live in the Neon table `pilot_students`.
- **Daily limit.** 30 answers per student per day by default (`daily_answer_cap`, India time). The DEMO code has 200.
- **Avatar minutes.** `monthly_avatar_min` (default 10) per student per month, enforced in the database. If the database fails, the hosted avatar is denied and the free avatar takes over.
- **Report this answer.** The flag under each answer stores the question, the answer and the reason for the team.
- **Dashboard.** `/admin` (enter `ADMIN_TOKEN`): usage per student for today and this month, and the latest reports.

## Settings in Vercel (Project, Settings, Environment Variables)
| Name | Purpose |
|---|---|
| `PILOT_MODE=1` | turns the access codes on (leave unset to keep the site open) |
| `PILOT_SECRET`, `ADMIN_TOKEN`, `DATABASE_URL` | already set (encrypted) |
| `AI_PROVIDER=free` | Gnani speech + Groq chat (`sarvam` to switch back) |
| `GNANI_API_KEY`, `REASONING_API_*` | speech and chat keys |
| `STT_PROVIDER` | `gnani` (default, more accurate) / `groq` (faster) / `auto` |
| `NEXT_PUBLIC_VOICE_ACK=0` | turns off the instant "hmm, okay" clip (default on) |
| `SIMLI_API_KEY`, `SIMLI_FACE_ID`, `NEXT_PUBLIC_AVATAR=simli` | hosted avatar (see AVATAR.md) |

## Day to day (all in Neon's SQL editor, project `tayyari-pilot`)
- Rename a student: `update pilot_students set name = 'Asha' where code = 'VG-XXXXXX';`
- Pause a student: `update pilot_students set active = false where code = 'VG-XXXXXX';`
- Change one student's limits: `update pilot_students set daily_answer_cap = 60, monthly_avatar_min = 20 where code = '...';`
- New code: `insert into pilot_students (code, name) values ('VG-NEW123', 'Name');`

## Before real students use it
1. Collect a parent or guardian consent note for each student (the app's checkbox is not verifiable consent; DPDP Rules apply to under-18s).
2. Set `PILOT_MODE=1`, redeploy, and open `/join` with `DEMO-VIGYA` to check the whole flow.
3. Watch `/admin` and the Gnani and Groq dashboards daily for the first week.
