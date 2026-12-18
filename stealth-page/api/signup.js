// POST { email, note?, src?, website? } -> stores an early-access signup in the stealth_waitlist table.
// "website" is a hidden honeypot field: bots fill it, people don't.
import { neon } from "@neondatabase/serverless";

const hits = new Map();
function limited(ip) {
  const now = Date.now();
  const h = (hits.get(ip) ?? []).filter((t) => now - t < 60_000);
  h.push(now);
  hits.set(ip, h);
  return h.length > 5;
}

const clip = (v, n) => (typeof v === "string" ? v.trim().slice(0, n) : "");

export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "method" });
  const ip = String(req.headers["x-forwarded-for"] ?? "").split(",")[0].trim() || "local";
  if (limited(ip)) return res.status(429).json({ error: "rate_limited" });
  const b = typeof req.body === "object" && req.body ? req.body : {};
  if (b.website) return res.status(200).json({ ok: true });
  const email = clip(b.email, 120).toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return res.status(400).json({ error: "invalid_email" });
  if (!process.env.DATABASE_URL) return res.status(503).json({ error: "no_database" });
  try {
    const sql = neon(process.env.DATABASE_URL);
    await sql`create table if not exists stealth_waitlist (
      id bigserial primary key, created_at timestamptz not null default now(),
      email text not null unique, note text, src text)`;
    const src = clip(b.src, 40).toLowerCase().replace(/[^a-z0-9_-]/g, "") || null;
    await sql`insert into stealth_waitlist (email, note, src) values (${email}, ${clip(b.note, 300) || null}, ${src})
      on conflict (email) do nothing`;
    return res.status(200).json({ ok: true });
  } catch (e) {
    console.error("[signup]", e.message);
    return res.status(503).json({ error: "unavailable" });
  }
}
