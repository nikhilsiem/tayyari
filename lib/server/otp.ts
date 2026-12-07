// One-time login codes sent by SMS. We generate the code ourselves, keep only an HMAC of it, and verify
// it here, so the limits below hold whichever SMS provider delivers it:
//   - 6 digits, valid 10 minutes, 5 wrong tries and it is dead
//   - one code every 30 s per number, at most 5 an hour per number
// Senders: MSG91 (MSG91_AUTH_KEY + MSG91_OTP_TEMPLATE_ID, a DLT-approved template with an OTP variable).
// Without them, outside production, a dev sender logs the code to the server console, and OTP_DEV_ECHO=1
// also returns it in the API response so scripts and tests can sign in. Production without a sender
// refuses to send (503 otp_unavailable) rather than pretend.
import { createHmac, randomInt, timingSafeEqual } from "node:crypto";
import { dbEnabled, sql } from "./db";
import { maskPhone } from "./phone";
import { authSecret } from "../session-token";

export type OtpPurpose = "login" | "parent";
const TTL_MS = 10 * 60_000;
const MAX_TRIES = 5;
const COOLDOWN_MS = 30_000;
const PER_HOUR = 5;

interface CodeRow {
  phone: string;
  purpose: OtpPurpose;
  hash: string;
  expires: number;
  tries: number;
  used: boolean;
  created: number;
}
// On globalThis: without a database, every route (bundled separately in development) shares one store.
const mem: CodeRow[] = ((globalThis as { __brightorOtp?: CodeRow[] }).__brightorOtp ??= []);
export function resetOtpForTests(): void {
  mem.length = 0;
  ready = null;
}

let ready: Promise<void> | null = null;
function ensureTable(): Promise<void> {
  ready ??= (async () => {
    await sql()`create table if not exists otp_codes (
      id bigserial primary key,
      phone text not null,
      purpose text not null,
      code_hash text not null,
      expires_at timestamptz not null,
      tries int not null default 0,
      used boolean not null default false,
      created_at timestamptz not null default now()
    )`;
    await sql()`create index if not exists otp_codes_phone on otp_codes (phone, purpose, created_at desc)`;
  })().catch((e) => {
    ready = null;
    throw e;
  });
  return ready;
}

function hashCode(phone: string, purpose: OtpPurpose, code: string): string {
  return createHmac("sha256", authSecret() ?? "").update(`${phone}:${purpose}:${code}`).digest("base64url");
}

export type Sender = "msg91" | "dev" | null;
export function otpSender(): Sender {
  if (process.env.MSG91_AUTH_KEY && process.env.MSG91_OTP_TEMPLATE_ID) return "msg91";
  if (process.env.VERCEL_ENV === "production" || process.env.NODE_ENV === "production") return null;
  return "dev";
}

/** Tests replace the SMS call. */
let deliverOverride: ((phone: string, code: string) => Promise<void>) | null = null;
export function setOtpDeliveryForTests(f: typeof deliverOverride): void {
  deliverOverride = f;
}

async function deliver(phone: string, code: string): Promise<void> {
  if (deliverOverride) return deliverOverride(phone, code);
  const sender = otpSender();
  if (sender === "dev") {
    console.info("[otp] dev code", JSON.stringify({ to: maskPhone(phone), code }));
    return;
  }
  // MSG91 SendOTP v5 with our own code. Check the request against the MSG91 dashboard's API page when the
  // account is opened: the template must carry the OTP variable and be DLT-approved.
  const url = new URL("https://control.msg91.com/api/v5/otp");
  url.searchParams.set("template_id", process.env.MSG91_OTP_TEMPLATE_ID!);
  url.searchParams.set("mobile", phone.replace(/^\+/, ""));
  url.searchParams.set("otp", code);
  url.searchParams.set("otp_expiry", String(TTL_MS / 60_000));
  const res = await fetch(url, { method: "POST", headers: { authkey: process.env.MSG91_AUTH_KEY!, "content-type": "application/json" }, body: "{}", signal: AbortSignal.timeout(8000) });
  const j = (await res.json().catch(() => ({}))) as { type?: string; message?: string };
  if (!res.ok || j.type === "error") throw new Error(`msg91 ${res.status} ${j.message ?? ""}`.trim());
}

export type SendResult = { ok: true; devCode?: string } | { ok: false; error: "otp_unavailable" | "otp_wait" | "otp_hourly_limit" | "otp_send_failed"; retryAfter?: number };

export async function sendOtp(phone: string, purpose: OtpPurpose, now = Date.now()): Promise<SendResult> {
  if (!otpSender() && !deliverOverride) return { ok: false, error: "otp_unavailable" };
  // Recent codes for this number: cooldown and hourly cap.
  let recent: number[];
  if (dbEnabled()) {
    await ensureTable();
    const rows = await sql()`select created_at from otp_codes where phone = ${phone} and created_at > now() - interval '1 hour' order by created_at desc`;
    recent = rows.map((r) => new Date(r.created_at as string).getTime());
  } else {
    recent = mem.filter((r) => r.phone === phone && now - r.created < 3_600_000).map((r) => r.created).sort((a, b) => b - a);
  }
  if (recent[0] && now - recent[0] < COOLDOWN_MS) return { ok: false, error: "otp_wait", retryAfter: Math.ceil((COOLDOWN_MS - (now - recent[0])) / 1000) };
  if (recent.length >= PER_HOUR) return { ok: false, error: "otp_hourly_limit", retryAfter: 3600 };

  const code = String(randomInt(0, 1_000_000)).padStart(6, "0");
  const hash = hashCode(phone, purpose, code);
  if (dbEnabled()) {
    await sql()`insert into otp_codes (phone, purpose, code_hash, expires_at) values (${phone}, ${purpose}, ${hash}, ${new Date(now + TTL_MS).toISOString()})`;
  } else {
    mem.push({ phone, purpose, hash, expires: now + TTL_MS, tries: 0, used: false, created: now });
  }
  try {
    await deliver(phone, code);
  } catch (e) {
    console.error("[otp] send failed", JSON.stringify({ to: maskPhone(phone), error: (e as Error).message }));
    return { ok: false, error: "otp_send_failed" };
  }
  const echo = process.env.OTP_DEV_ECHO === "1" && otpSender() === "dev";
  return echo ? { ok: true, devCode: code } : { ok: true };
}

export type VerifyResult = "ok" | "wrong" | "expired" | "too_many_tries";

/** Checks the newest unused code for this number and purpose; a right code works once. */
export async function verifyOtp(phone: string, purpose: OtpPurpose, code: unknown, now = Date.now()): Promise<VerifyResult> {
  const c = typeof code === "string" ? code.replace(/\s/g, "") : "";
  if (dbEnabled()) {
    await ensureTable();
    const rows = await sql()`select id, code_hash, expires_at, tries from otp_codes
      where phone = ${phone} and purpose = ${purpose} and not used order by created_at desc limit 1`;
    const r = rows[0];
    if (!r || new Date(r.expires_at as string).getTime() < now) return "expired";
    if (Number(r.tries) >= MAX_TRIES) return "too_many_tries";
    if (/^\d{6}$/.test(c) && same(String(r.code_hash), hashCode(phone, purpose, c))) {
      await sql()`update otp_codes set used = true where id = ${r.id}`;
      return "ok";
    }
    await sql()`update otp_codes set tries = tries + 1 where id = ${r.id}`;
    return Number(r.tries) + 1 >= MAX_TRIES ? "too_many_tries" : "wrong";
  }
  const r = mem.filter((x) => x.phone === phone && x.purpose === purpose && !x.used).sort((a, b) => b.created - a.created)[0];
  if (!r || r.expires < now) return "expired";
  if (r.tries >= MAX_TRIES) return "too_many_tries";
  if (/^\d{6}$/.test(c) && same(r.hash, hashCode(phone, purpose, c))) {
    r.used = true;
    return "ok";
  }
  r.tries++;
  return r.tries >= MAX_TRIES ? "too_many_tries" : "wrong";
}

function same(a: string, b: string): boolean {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}
