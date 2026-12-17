// Public beta waitlist: who wants Vigya, which channel brought them, what they say they would pay,
// and who referred them. Students under 18 are not stored; the page asks them to send a parent instead.
import { dbEnabled, sql, type Row } from "./db";

export const ROLES = ["parent", "student18", "teacher"] as const;
export const EXAMS = ["jee", "neet", "boards", "other"] as const;
export const PRICES = ["free_only", "49_week", "149_month", "999_year"] as const;
export type Role = (typeof ROLES)[number];

export interface WaitlistInput {
  role: Role;
  exam: (typeof EXAMS)[number];
  language: string;
  contact: string;
  contactKind: "whatsapp" | "email";
  city?: string;
  price: (typeof PRICES)[number];
  pain?: string;
  src?: string;
  referredBy?: string;
}

const clip = (v: unknown, max: number): string | undefined => (typeof v === "string" && v.trim() ? v.trim().slice(0, max) : undefined);
const oneOf = <T extends string>(list: readonly T[], v: unknown): T | null => (list.includes(v as T) ? (v as T) : null);

/** An Indian mobile (10 digits starting 6-9, optional +91/0) or an email. Returns the normalised value. */
export function parseContact(raw: unknown): { contact: string; contactKind: "whatsapp" | "email" } | null {
  const s = clip(raw, 120);
  if (!s) return null;
  if (/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(s)) return { contact: s.toLowerCase(), contactKind: "email" };
  const d = s.replace(/[\s\-()]/g, "").replace(/^(\+?91|0)(?=\d{10}$)/, "");
  if (/^[6-9]\d{9}$/.test(d)) return { contact: `+91${d}`, contactKind: "whatsapp" };
  return null;
}

/** Channel tag from ?src= or utm_source: lower-case letters, digits, dash, underscore. */
export function cleanTag(v: unknown, max = 40): string | undefined {
  const s = typeof v === "string" ? v.toLowerCase().replace(/[^a-z0-9_-]/g, "").slice(0, max) : "";
  return s || undefined;
}

export function parseWaitlist(body: unknown): WaitlistInput | null {
  const b = (body ?? {}) as Record<string, unknown>;
  const role = oneOf(ROLES, b.role);
  const exam = oneOf(EXAMS, b.exam);
  const price = oneOf(PRICES, b.price);
  const c = parseContact(b.contact);
  if (!role || !exam || !price || !c || b.consent !== true) return null;
  return {
    role,
    exam,
    price,
    ...c,
    language: cleanTag(b.language, 10) ?? "en",
    city: clip(b.city, 60),
    pain: clip(b.pain, 400),
    src: cleanTag(b.src),
    referredBy: cleanTag(b.ref, 12)?.toUpperCase(),
  };
}

let ready = false;
async function ensureTable(): Promise<void> {
  if (ready) return;
  await sql()`create table if not exists beta_waitlist (
    id bigserial primary key,
    created_at timestamptz not null default now(),
    role text not null, exam text not null, language text not null,
    contact text not null unique, contact_kind text not null,
    city text, price text not null, pain text, src text,
    ref_code text not null unique, referred_by text,
    preorder_clicked_at timestamptz)`;
  ready = true;
}

const ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
export function newRefCode(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(6));
  return Array.from(bytes, (b) => ALPHABET[b % ALPHABET.length]).join("");
}

/** Saves the signup (a repeat signup with the same contact keeps the first row) and returns its referral code. */
export async function joinWaitlist(w: WaitlistInput): Promise<{ refCode: string }> {
  if (!dbEnabled()) return { refCode: "" };
  await ensureTable();
  const rows = await sql()`
    insert into beta_waitlist (role, exam, language, contact, contact_kind, city, price, pain, src, ref_code, referred_by)
    values (${w.role}, ${w.exam}, ${w.language}, ${w.contact}, ${w.contactKind}, ${w.city ?? null}, ${w.price}, ${w.pain ?? null},
      ${w.src ?? null}, ${newRefCode()}, ${w.referredBy ?? null})
    on conflict (contact) do update set contact = excluded.contact
    returning ref_code`;
  return { refCode: String(rows[0]?.ref_code ?? "") };
}

export async function markPreorderClick(refCode: string): Promise<void> {
  if (!dbEnabled()) return;
  await ensureTable();
  await sql()`update beta_waitlist set preorder_clicked_at = coalesce(preorder_clicked_at, now()) where ref_code = ${refCode}`;
}

export interface WaitlistSummary {
  total: number;
  bySource: Row[];
  byPrice: Row[];
  latest: Row[];
}

/** For /admin: signups and paid intent per channel, the price answers, and the latest signups. */
export async function waitlistSummary(): Promise<WaitlistSummary> {
  await ensureTable();
  const bySource = await sql()`
    select coalesce(src, 'direct') as src, count(*) as signups,
      count(*) filter (where price <> 'free_only') as would_pay,
      count(*) filter (where preorder_clicked_at is not null) as preorder_clicks,
      count(*) filter (where referred_by is not null) as referred
    from beta_waitlist group by 1 order by signups desc`;
  const byPrice = await sql()`select price, count(*) as n from beta_waitlist group by price order by n desc`;
  const latest = await sql()`
    select w.created_at, w.role, w.exam, w.language, w.city, w.price, w.src, w.pain, w.ref_code,
      (select count(*) from beta_waitlist r where r.referred_by = w.ref_code) as referrals
    from beta_waitlist w order by w.created_at desc limit 50`;
  const total = bySource.reduce((s, r) => s + Number(r.signups ?? 0), 0);
  return { total, bySource, byPrice, latest };
}
