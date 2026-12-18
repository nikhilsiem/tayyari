# Stealth "coming soon" page

A neutral early-access page that shows no product name, no topic and no link to the main app.
Static `index.html` plus one function, `api/signup.js`, which stores emails in the Neon table `stealth_waitlist` (created on first signup).

## Deploy (keep it separate from the main app)
1. Vercel → Add New Project → import this repo → **Root Directory: `stealth-page`**, Framework: Other.
2. Give the project a neutral name (it shows in the `*.vercel.app` URL), and attach a neutral domain.
3. Environment variable `DATABASE_URL` (the same Neon database is fine; a separate one hides more).
4. Share links with `?src=linkedin`, `?src=x` etc. to see where signups came from.

Read signups in Neon: `select created_at, email, note, src from stealth_waitlist order by created_at desc;`
