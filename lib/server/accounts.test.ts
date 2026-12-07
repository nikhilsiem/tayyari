// Phone login, profile, parental consent and deletion, end to end through the routes (in-memory storage).
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { POST as otpSend } from "@/app/api/auth/otp/route";
import { POST as otpVerify } from "@/app/api/auth/verify/route";
import { DELETE as meDelete, GET as meGet, PATCH as mePatch } from "@/app/api/auth/me/route";
import { POST as consentRequest } from "@/app/api/auth/consent/route";
import { GET as consentGet, POST as consentPost } from "@/app/api/auth/consent/[token]/route";
import { middleware } from "@/middleware";
import { NextRequest } from "next/server";
import { resetRateLimits } from "./http";
import { resetOtpForTests, sendOtp, setOtpDeliveryForTests, verifyOtp } from "./otp";
import { isMinor, parseProfile, resetAccountsForTests } from "./accounts";
import { maskPhone, normalizePhone } from "./phone";
import { SESSION_COOKIE, signSession, verifySession } from "../session-token";

const sent: { phone: string; code: string }[] = [];
let ip = 0;
beforeEach(() => {
  delete process.env.DATABASE_URL;
  delete process.env.ACCOUNTS_REQUIRED;
  delete process.env.PILOT_MODE;
  resetRateLimits();
  resetOtpForTests();
  resetAccountsForTests();
  sent.length = 0;
  setOtpDeliveryForTests(async (phone, code) => void sent.push({ phone, code }));
  ip++;
});
afterEach(() => setOtpDeliveryForTests(null));

const year = new Date().getFullYear();
function req(url: string, body?: unknown, cookie?: string, method = body === undefined ? "GET" : "POST") {
  const headers: Record<string, string> = { "content-type": "application/json", "x-forwarded-for": `10.0.0.${ip}` };
  if (cookie) headers.cookie = cookie;
  return new Request(`http://x${url}`, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
}
const cookieOf = (res: Response) => /br_session=([^;]*)/.exec(res.headers.get("set-cookie") ?? "")?.[1] ?? "";
const ctx = (token: string) => ({ params: Promise.resolve({ token }) });

async function signIn(phone = "98765 43210"): Promise<string> {
  expect((await otpSend(req("/api/auth/otp", { phone }))).status).toBe(200);
  const res = await otpVerify(req("/api/auth/verify", { phone, code: sent.at(-1)!.code }));
  expect(res.status).toBe(200);
  return `${SESSION_COOKIE}=${cookieOf(res)}`;
}

describe("phone numbers", () => {
  it("normalises Indian mobiles and rejects the rest", () => {
    for (const p of ["9876543210", "+91 98765 43210", "09876543210", "919876543210", "0091-98765-43210"]) expect(normalizePhone(p)).toBe("+919876543210");
    for (const p of ["5876543210", "98765", "+1 4155552671", 9876543210]) expect(normalizePhone(p)).toBeNull();
    expect(maskPhone("+919876543210")).toBe("+91 98xxxxxx10");
  });
});

describe("login codes", () => {
  it("works once, and dies after 5 wrong tries", async () => {
    const t = Date.now();
    expect(await sendOtp("+919876543210", "login", t)).toEqual({ ok: true });
    const code = sent[0]!.code;
    expect(code).toMatch(/^\d{6}$/);
    expect(await verifyOtp("+919876543210", "parent", code, t)).toBe("expired"); // other purpose
    expect(await verifyOtp("+919876543210", "login", code, t)).toBe("ok");
    expect(await verifyOtp("+919876543210", "login", code, t)).toBe("expired"); // used

    await sendOtp("+919876543210", "login", t + 31_000);
    const wrong = sent[1]!.code === "000000" ? "111111" : "000000";
    for (let i = 0; i < 4; i++) expect(await verifyOtp("+919876543210", "login", wrong, t + 31_000)).toBe("wrong");
    expect(await verifyOtp("+919876543210", "login", wrong, t + 31_000)).toBe("too_many_tries");
    expect(await verifyOtp("+919876543210", "login", sent[1]!.code, t + 31_000)).toBe("too_many_tries");
  });
  it("expires after 10 minutes", async () => {
    const t = Date.now();
    await sendOtp("+919876543210", "login", t);
    expect(await verifyOtp("+919876543210", "login", sent[0]!.code, t + 10 * 60_000 + 1)).toBe("expired");
  });
  it("waits 30 s between codes and sends at most 5 an hour", async () => {
    const t = Date.now();
    expect((await sendOtp("+919876543210", "login", t)).ok).toBe(true);
    expect(await sendOtp("+919876543210", "login", t + 5_000)).toMatchObject({ ok: false, error: "otp_wait" });
    for (let i = 1; i < 5; i++) expect((await sendOtp("+919876543210", "login", t + i * 31_000)).ok).toBe(true);
    expect(await sendOtp("+919876543210", "login", t + 6 * 31_000)).toMatchObject({ ok: false, error: "otp_hourly_limit" });
  });
  it("refuses to send in production without an SMS provider", async () => {
    setOtpDeliveryForTests(null);
    const prev = process.env.VERCEL_ENV;
    process.env.VERCEL_ENV = "production";
    try {
      expect(await sendOtp("+919876543210", "login")).toEqual({ ok: false, error: "otp_unavailable" });
    } finally {
      if (prev === undefined) delete process.env.VERCEL_ENV;
      else process.env.VERCEL_ENV = prev;
    }
  });
});

describe("session cookie", () => {
  it("rejects a tampered or expired cookie", async () => {
    const v = await signSession({ accountId: "a1", status: "ok", expires: Date.now() + 1000 }, "s".repeat(32));
    expect(await verifySession(v, "s".repeat(32))).toMatchObject({ accountId: "a1", status: "ok" });
    expect(await verifySession(v, "t".repeat(32))).toBeNull();
    const [p, sig] = v.split(".");
    const forged = Buffer.from(JSON.stringify({ a: "a1", s: "ok", e: Date.now() + 9e9 })).toString("base64url");
    expect(await verifySession(`${forged}.${sig}`, "s".repeat(32))).toBeNull();
    expect(await verifySession(`${p}.${sig}`, "s".repeat(32), Date.now() + 2000)).toBeNull();
  });
});

describe("profile and age", () => {
  it("validates the profile; teachers must be adults", () => {
    expect(parseProfile({ name: "A", role: "student", birthYear: year - 15 })).toBe("invalid_name");
    expect(parseProfile({ name: "Asha", role: "parent", birthYear: year - 15 })).toBe("invalid_role");
    expect(parseProfile({ name: "Asha", role: "student", birthYear: year + 1 })).toBe("invalid_birth_year");
    expect(parseProfile({ name: "Asha", role: "teacher", birthYear: year - 16 })).toBe("teacher_must_be_adult");
    expect(parseProfile({ name: "Asha", role: "teacher", birthYear: year - 18 })).toBe("teacher_must_be_adult");
    expect(parseProfile({ name: "Asha", role: "teacher", birthYear: year - 18, adultConfirmed: true })).toMatchObject({ role: "teacher" });
  });
  it("treats the borderline birth year as a minor unless confirmed", () => {
    expect(isMinor({ birthYear: year - 17, adultConfirmed: true }, year)).toBe(true);
    expect(isMinor({ birthYear: year - 18, adultConfirmed: false }, year)).toBe(true);
    expect(isMinor({ birthYear: year - 18, adultConfirmed: true }, year)).toBe(false);
    expect(isMinor({ birthYear: year - 30, adultConfirmed: false }, year)).toBe(false);
  });
});

describe("the whole flow", () => {
  it("an adult student is ready after the profile", async () => {
    let cookie = await signIn();
    expect(await (await meGet(req("/api/auth/me", undefined, cookie))).json()).toMatchObject({ signedIn: true, status: "profile" });
    const res = await mePatch(req("/api/auth/me", { name: "Ravi Kumar", role: "student", birthYear: year - 20 }, cookie, "PATCH"));
    expect(await res.json()).toMatchObject({ status: "ok", account: { name: "Ravi Kumar", phone: "+91 98xxxxxx10" } });
    cookie = `${SESSION_COOKIE}=${cookieOf(res)}`;
    expect(await consentRequest(req("/api/auth/consent", { parentPhone: "9123456780" }, cookie)).then((r) => r.json())).toMatchObject({ error: "consent_not_needed" });
  });

  it("a minor needs a parent's verified consent; the parent can withdraw it", async () => {
    process.env.ACCOUNTS_REQUIRED = "1";
    let cookie = await signIn();
    let res = await mePatch(req("/api/auth/me", { name: "Asha Verma", role: "student", birthYear: year - 15 }, cookie, "PATCH"));
    expect(await res.json()).toMatchObject({ status: "consent", consent: null });
    cookie = `${SESSION_COOKIE}=${cookieOf(res)}`;

    // The middleware stops the student before consent.
    const gate = () => middleware(new NextRequest("http://x/api/chat", { method: "POST", headers: { cookie } }));
    expect((await gate()).status).toBe(403);
    expect(await (await gate()).json()).toEqual({ error: "consent_required" });

    // The parent's phone cannot be the student's own.
    expect((await consentRequest(req("/api/auth/consent", { parentPhone: "9876543210" }, cookie))).status).toBe(400);
    res = await consentRequest(req("/api/auth/consent", { parentPhone: "91234 56780" }, cookie));
    const j = (await res.json()) as { consent: { link: string; parentPhone: string } };
    expect(j.consent.parentPhone).toBe("+91 91xxxxxx80");
    const token = j.consent.link.replace("/consent/", "");

    // The parent opens the link: first name only, masked number.
    expect(await (await consentGet(req(`/api/auth/consent/${token}`), ctx(token))).json()).toMatchObject({ child: "Asha", parentPhone: "+91 91xxxxxx80", status: "pending" });
    // Agreeing needs the code sent to the parent's phone, not the student's.
    expect((await consentPost(req("/x", { action: "send" }), ctx(token))).status).toBe(200);
    expect(sent.at(-1)!.phone).toBe("+919123456780");
    expect((await consentPost(req("/x", { action: "grant", code: "12345x" }), ctx(token))).status).toBe(401);
    res = await consentPost(req("/x", { action: "grant", code: sent.at(-1)!.code }), ctx(token));
    expect(await res.json()).toMatchObject({ ok: true, status: "granted" });

    // The student's next /me refreshes the cookie to "ok", and the middleware lets them through.
    res = await meGet(req("/api/auth/me", undefined, cookie));
    expect(await res.json()).toMatchObject({ status: "ok", consent: { status: "granted" } });
    cookie = `${SESSION_COOKIE}=${cookieOf(res)}`;
    expect((await gate()).status).toBe(200);

    // Withdrawal: the parent verifies again and revokes; the student is stopped at the next refresh.
    // (The 30 s resend cooldown would block a second code straight away: start the code store afresh.)
    resetOtpForTests();
    await sendOtp("+919123456780", "parent");
    expect(await (await consentPost(req("/x", { action: "revoke", code: sent.at(-1)!.code }), ctx(token))).json()).toMatchObject({ status: "revoked" });
    res = await meGet(req("/api/auth/me", undefined, cookie));
    expect(await res.json()).toMatchObject({ status: "consent" });
    cookie = `${SESSION_COOKIE}=${cookieOf(res)}`;
    expect((await gate()).status).toBe(403);
  });

  it("deleting the account signs out and the consent link stops working", async () => {
    let cookie = await signIn();
    const res = await mePatch(req("/api/auth/me", { name: "Asha", role: "student", birthYear: year - 14 }, cookie, "PATCH"));
    cookie = `${SESSION_COOKIE}=${cookieOf(res)}`;
    const c = (await (await consentRequest(req("/api/auth/consent", { parentPhone: "9123456780" }, cookie))).json()) as { consent: { link: string } };
    const token = c.consent.link.replace("/consent/", "");
    const del = await meDelete(req("/api/auth/me", undefined, cookie, "DELETE"));
    expect(await del.json()).toMatchObject({ signedIn: false, deleted: true });
    expect(del.headers.get("set-cookie")).toMatch(/Max-Age=0/);
    expect((await meGet(req("/api/auth/me", undefined, cookie))).headers.get("set-cookie")).toMatch(/Max-Age=0/);
    expect((await consentGet(req("/x"), ctx(token))).status).toBe(404);
  });

  it("the middleware asks for a login when accounts are required", async () => {
    process.env.ACCOUNTS_REQUIRED = "1";
    const res = await middleware(new NextRequest("http://x/api/chat", { method: "POST" }));
    expect(res.status).toBe(401);
    delete process.env.ACCOUNTS_REQUIRED;
    expect((await middleware(new NextRequest("http://x/api/chat", { method: "POST" }))).status).toBe(200);
  });
});

describe("synced data", () => {
  it("only a signed-in account in good standing can read and write it; deletion erases it", async () => {
    const { GET: dataGet, PUT: dataPut } = await import("@/app/api/auth/data/route");
    expect((await dataGet(req("/api/auth/data"))).status).toBe(401);
    let cookie = await signIn();
    let res = await mePatch(req("/api/auth/me", { name: "Asha", role: "student", birthYear: year - 14 }, cookie, "PATCH"));
    cookie = `${SESSION_COOKIE}=${cookieOf(res)}`;
    // Under 18 without a parent's consent: nothing is stored.
    expect(await (await dataPut(req("/api/auth/data", { kind: "progress", data: { d: { n: 1, c: 1 } } }, cookie, "PUT"))).json()).toEqual({ error: "consent_required" });
    res = await mePatch(req("/api/auth/me", { name: "Asha", role: "student", birthYear: year - 30 }, cookie, "PATCH"));
    cookie = `${SESSION_COOKIE}=${cookieOf(res)}`;
    expect((await dataPut(req("/api/auth/data", { kind: "secrets", data: {} }, cookie, "PUT"))).status).toBe(400);
    expect((await dataPut(req("/api/auth/data", { kind: "prefs", data: { at: 1, values: { x: "y".repeat(30_000) } } }, cookie, "PUT"))).status).toBe(413);
    expect((await dataPut(req("/api/auth/data", { kind: "progress", data: { d: { n: 1, c: 1 } } }, cookie, "PUT"))).status).toBe(200);
    expect(await (await dataGet(req("/api/auth/data", undefined, cookie))).json()).toEqual({ progress: { d: { n: 1, c: 1 } } });
    await meDelete(req("/api/auth/me", undefined, cookie, "DELETE"));
    resetOtpForTests(); // the 30 s resend wait
    cookie = await signIn(); // the same number makes a new, empty account
    res = await mePatch(req("/api/auth/me", { name: "Asha", role: "student", birthYear: year - 30 }, cookie, "PATCH"));
    cookie = `${SESSION_COOKIE}=${cookieOf(res)}`;
    expect(await (await dataGet(req("/api/auth/data", undefined, cookie))).json()).toEqual({});
  });
});
