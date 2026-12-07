// Shared by the /api/auth routes: issue the session cookie for an account's current status.
import { NextResponse } from "next/server";
import { authSecret, SESSION_MAX_AGE, sessionCookieHeader, signSession } from "../session-token";
import { maskPhone } from "./phone";
import type { Account, Consent } from "./accounts";
import type { SessionStatus } from "../session-token";

export function publicAccount(a: Account, consent: Consent | null, status: SessionStatus) {
  return {
    status,
    account: { name: a.name, role: a.role, birthYear: a.birthYear, phone: maskPhone(a.phone) },
    consent: consent ? { status: consent.status, parentPhone: maskPhone(consent.parentPhone), link: consent.status === "pending" ? `/consent/${consent.token}` : null } : null,
  };
}

export async function withSession(body: Record<string, unknown>, accountId: string, status: SessionStatus): Promise<Response> {
  const secret = authSecret();
  if (!secret) return NextResponse.json({ error: "auth_misconfigured" }, { status: 503 });
  const res = NextResponse.json(body, { headers: { "Cache-Control": "no-store" } });
  res.headers.append("Set-Cookie", sessionCookieHeader(await signSession({ accountId, status, expires: Date.now() + SESSION_MAX_AGE * 1000 }, secret)));
  return res;
}
