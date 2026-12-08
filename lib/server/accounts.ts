// Phone accounts and verifiable parental consent (India's DPDP Act, s.9: a child's data needs a parent's
// verifiable consent before it is processed). The flow:
//   1. Anyone signs in with a code sent to their phone (lib/server/otp.ts): one account per number.
//   2. They give a name, a role (student or teacher) and a birth year. Teachers must be adults.
//   3. A student under 18 names a parent's phone (not their own). The parent opens a consent link, reads
//      the notice, proves they hold that phone with a second code, and agrees. Only then can the student ask
//      questions. The parent can withdraw at the same link at any time; the student is stopped again.
//   4. Deleting an account removes the phone, the name and the student's questions on teachers' dashboards.
//      A teacher account's teachers stay, manageable by their private link. Synced chats and progress go.
// Without DATABASE_URL everything lives in memory (local development and tests).
import { randomBytes } from "node:crypto";
import { dbEnabled, sql, type Row } from "./db";
import { studentHash } from "./teacher-stats";
import { releaseTeachers } from "./teachers";
import { deleteAccountData } from "./account-data";
import type { SessionStatus } from "../session-token";

/** Bump when the parent's notice (lib/consent-notice.ts) changes in substance; stored with each consent. */
export const CONSENT_NOTICE_VERSION = "2026-12-07";

export type Role = "student" | "teacher";
export interface Account {
  id: string;
  phone: string;
  name: string;
  role: Role | null;
  birthYear: number | null;
  /** Born in the year that makes them 18 this year and confirmed they have had their birthday. */
  adultConfirmed: boolean;
  createdAt: string;
}
export type ConsentStatus = "pending" | "granted" | "revoked";
export interface Consent {
  token: string;
  studentId: string;
  parentPhone: string;
  status: ConsentStatus;
  noticeVersion: string;
  requestedAt: string;
  decidedAt: string | null;
}

// ---------------------------------------------------------------- storage
// On globalThis: without a database, every route (bundled separately in development) shares one store.
const g = globalThis as { __brightorAccounts?: Map<string, Account>; __brightorConsents?: Map<string, Consent> };
const memAccounts = (g.__brightorAccounts ??= new Map<string, Account>());
const memConsents = (g.__brightorConsents ??= new Map<string, Consent>());
export function resetAccountsForTests(): void {
  memAccounts.clear();
  memConsents.clear();
  cache.clear();
  ready = null;
}

let ready: Promise<void> | null = null;
function ensureTables(): Promise<void> {
  ready ??= (async () => {
    await sql()`create table if not exists accounts (
      id text primary key,
      phone text unique,
      name text not null default '',
      role text,
      birth_year int,
      adult_confirmed boolean not null default false,
      created_at timestamptz not null default now(),
      deleted_at timestamptz
    )`;
    await sql()`create table if not exists parental_consents (
      token text primary key,
      student_id text not null,
      parent_phone text not null,
      status text not null,
      notice_version text not null,
      requested_at timestamptz not null default now(),
      decided_at timestamptz,
      decided_ip text,
      decided_agent text
    )`;
    await sql()`create index if not exists parental_consents_student on parental_consents (student_id, requested_at desc)`;
  })().catch((e) => {
    ready = null;
    throw e;
  });
  return ready;
}

const iso = (v: unknown): string => new Date(v as string).toISOString();
const rowToAccount = (r: Row): Account => ({
  id: String(r.id),
  phone: String(r.phone ?? ""),
  name: String(r.name ?? ""),
  role: r.role === "student" || r.role === "teacher" ? r.role : null,
  birthYear: r.birth_year == null ? null : Number(r.birth_year),
  adultConfirmed: r.adult_confirmed === true,
  createdAt: iso(r.created_at),
});
const rowToConsent = (r: Row): Consent => ({
  token: String(r.token),
  studentId: String(r.student_id),
  parentPhone: String(r.parent_phone),
  status: r.status as ConsentStatus,
  noticeVersion: String(r.notice_version),
  requestedAt: iso(r.requested_at),
  decidedAt: r.decided_at ? iso(r.decided_at) : null,
});

const newId = (bytes: number) => randomBytes(bytes).toString("base64url");

// ---------------------------------------------------------------- age and status
const yearNow = () => Number(new Intl.DateTimeFormat("en-IN", { year: "numeric", timeZone: "Asia/Kolkata" }).format(new Date()));

/** Under 18, or born in the borderline year without confirming the birthday has passed. */
export function isMinor(a: Pick<Account, "birthYear" | "adultConfirmed">, year = yearNow()): boolean {
  if (a.birthYear == null) return true;
  const diff = year - a.birthYear;
  return diff < 18 || (diff === 18 && !a.adultConfirmed);
}

export function statusOf(a: Account, consent: Consent | null): SessionStatus {
  if (!a.name || !a.role || a.birthYear == null) return "profile";
  if (a.role === "student" && isMinor(a)) return consent?.status === "granted" ? "ok" : "consent";
  return "ok";
}

// ---------------------------------------------------------------- accounts
export async function findOrCreateAccount(phone: string): Promise<Account> {
  if (!dbEnabled()) {
    for (const a of memAccounts.values()) if (a.phone === phone) return a;
    const a: Account = { id: newId(12), phone, name: "", role: null, birthYear: null, adultConfirmed: false, createdAt: new Date().toISOString() };
    memAccounts.set(a.id, a);
    return a;
  }
  await ensureTables();
  const id = newId(12);
  await sql()`insert into accounts (id, phone) values (${id}, ${phone}) on conflict (phone) do nothing`;
  const rows = await sql()`select * from accounts where phone = ${phone} and deleted_at is null`;
  return rowToAccount(rows[0]!);
}

export async function getAccount(id: string): Promise<Account | null> {
  if (!dbEnabled()) return memAccounts.get(id) ?? null;
  await ensureTables();
  const rows = await sql()`select * from accounts where id = ${id} and deleted_at is null`;
  return rows[0] ? rowToAccount(rows[0]) : null;
}

export interface ProfileInput {
  name: string;
  role: Role;
  birthYear: number;
  adultConfirmed: boolean;
}

export function parseProfile(body: unknown, year = yearNow()): ProfileInput | string {
  const b = (body ?? {}) as Record<string, unknown>;
  const name = typeof b.name === "string" ? b.name.replace(/\s+/g, " ").trim().slice(0, 60) : "";
  if (name.length < 2) return "invalid_name";
  if (b.role !== "student" && b.role !== "teacher") return "invalid_role";
  const birthYear = Number(b.birthYear);
  if (!Number.isInteger(birthYear) || birthYear < year - 100 || birthYear > year - 5) return "invalid_birth_year";
  const p: ProfileInput = { name, role: b.role, birthYear, adultConfirmed: b.adultConfirmed === true };
  if (p.role === "teacher" && isMinor(p, year)) return "teacher_must_be_adult";
  return p;
}

export async function updateProfile(id: string, p: ProfileInput): Promise<Account | null> {
  cache.delete(id);
  if (!dbEnabled()) {
    const a = memAccounts.get(id);
    if (!a) return null;
    Object.assign(a, p);
    return a;
  }
  await ensureTables();
  const rows = await sql()`update accounts set name = ${p.name}, role = ${p.role}, birth_year = ${p.birthYear}, adult_confirmed = ${p.adultConfirmed}
    where id = ${id} and deleted_at is null returning *`;
  return rows[0] ? rowToAccount(rows[0]) : null;
}

// ---------------------------------------------------------------- consent
export async function latestConsent(studentId: string): Promise<Consent | null> {
  if (!dbEnabled()) {
    return [...memConsents.values()].filter((c) => c.studentId === studentId).sort((a, b) => b.requestedAt.localeCompare(a.requestedAt))[0] ?? null;
  }
  await ensureTables();
  const rows = await sql()`select * from parental_consents where student_id = ${studentId} order by requested_at desc limit 1`;
  return rows[0] ? rowToConsent(rows[0]) : null;
}

export async function getConsent(token: string): Promise<Consent | null> {
  if (!/^[\w-]{20,64}$/.test(token)) return null;
  if (!dbEnabled()) return memConsents.get(token) ?? null;
  await ensureTables();
  const rows = await sql()`select * from parental_consents where token = ${token}`;
  return rows[0] ? rowToConsent(rows[0]) : null;
}

/** A new request replaces an earlier pending one (a typo in the parent's number); a granted consent stays. */
export async function requestConsent(student: Account, parentPhone: string): Promise<Consent> {
  cache.delete(student.id);
  const c: Consent = { token: newId(24), studentId: student.id, parentPhone, status: "pending", noticeVersion: CONSENT_NOTICE_VERSION, requestedAt: new Date().toISOString(), decidedAt: null };
  if (!dbEnabled()) {
    for (const [k, v] of memConsents) if (v.studentId === student.id && v.status === "pending") memConsents.delete(k);
    memConsents.set(c.token, c);
    return c;
  }
  await ensureTables();
  await sql()`delete from parental_consents where student_id = ${student.id} and status = 'pending'`;
  await sql()`insert into parental_consents (token, student_id, parent_phone, status, notice_version) values (${c.token}, ${c.studentId}, ${c.parentPhone}, 'pending', ${c.noticeVersion})`;
  return c;
}

/** Records the parent's decision with when, from where and the notice they saw. */
export async function decideConsent(token: string, status: "granted" | "revoked", ip: string, agent: string): Promise<Consent | null> {
  const c = await getConsent(token);
  if (!c) return null;
  cache.delete(c.studentId);
  const at = new Date().toISOString();
  if (!dbEnabled()) {
    Object.assign(c, { status, decidedAt: at, noticeVersion: CONSENT_NOTICE_VERSION });
    return c;
  }
  const rows = await sql()`update parental_consents set status = ${status}, decided_at = ${at}, decided_ip = ${ip.slice(0, 64)},
    decided_agent = ${agent.slice(0, 200)}, notice_version = ${CONSENT_NOTICE_VERSION} where token = ${token} returning *`;
  return rows[0] ? rowToConsent(rows[0]) : null;
}

// ---------------------------------------------------------------- state, with a short cache
const TTL_MS = 30_000;
const cache = new Map<string, { at: number; v: { account: Account; consent: Consent | null; status: SessionStatus } | null }>();

/** The account, its latest consent and the resulting status; null when the account is gone. */
export async function accountState(id: string, fresh = false): Promise<{ account: Account; consent: Consent | null; status: SessionStatus } | null> {
  const hit = cache.get(id);
  if (hit && !fresh && Date.now() - hit.at < TTL_MS) return hit.v;
  const account = await getAccount(id);
  const consent = account?.role === "student" ? await latestConsent(id) : null;
  const v = account ? { account, consent, status: statusOf(account, consent) } : null;
  cache.set(id, { at: Date.now(), v });
  return v;
}

/** The raw student id behind the per-teacher hash used by memory, the dashboard and flags. */
export const accountStudentKey = (accountId: string) => `acc:${accountId}`;

/** Erase an account: phone and name go, consents are closed, and the student's rows on teachers' dashboards are deleted. */
export async function deleteAccount(id: string): Promise<boolean> {
  cache.delete(id);
  await releaseTeachers(id).catch((e) => console.error("[accounts] release teachers failed:", (e as Error).message));
  await deleteAccountData(id); // synced chats, progress and settings
  if (!dbEnabled()) {
    for (const [k, v] of memConsents) if (v.studentId === id) memConsents.delete(k);
    return memAccounts.delete(id);
  }
  await ensureTables();
  const rows = await sql()`update accounts set phone = null, name = '', deleted_at = now() where id = ${id} and deleted_at is null returning id`;
  if (!rows[0]) return false;
  await sql()`update parental_consents set status = 'revoked', decided_at = coalesce(decided_at, now()) where student_id = ${id} and status <> 'revoked'`;
  await sql()`update parental_consents set parent_phone = '' where student_id = ${id}`;
  // The per-teacher hashes of this student, for every teacher they could have asked.
  try {
    const teachers = await sql()`select distinct teacher_id from teacher_events`;
    const hashes = teachers.map((t) => studentHash(String(t.teacher_id), accountStudentKey(id)));
    if (hashes.length) {
      await sql()`delete from teacher_events where student = any(${hashes})`;
      await sql()`delete from teacher_flags where student = any(${hashes})`.catch(() => undefined);
      await sql()`delete from homework_done where student = any(${hashes})`.catch(() => undefined);
      await sql()`delete from teacher_threads where student = any(${hashes})`.catch(() => undefined);
      await sql()`delete from teacher_student_notes where student = any(${hashes})`.catch(() => undefined);
      await sql()`delete from usage_meter where student = any(${hashes})`.catch(() => undefined);
    }
  } catch (e) {
    console.error("[accounts] delete student rows failed:", (e as Error).message);
  }
  return true;
}
