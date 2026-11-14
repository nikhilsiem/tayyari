// Teacher sign-in: the invite link sets a signed cookie holding the teacher id (same HMAC scheme as the pilot cookie).
import { PILOT_COOKIE_MAX_AGE, cookieValue, signPilotCookie, verifyPilotCookie } from "@/lib/pilot-token";
import { teacherById } from "./store";
import type { Teacher } from "./types";

import { TEACHER_COOKIE } from "./cookie-name";
export { TEACHER_COOKIE };

export function teacherSecret(): string | null {
  return process.env.PILOT_SECRET?.trim() || (process.env.NODE_ENV === "production" ? null : "dev-secret-not-for-production");
}

export async function teacherCookieHeader(teacherId: string): Promise<string | null> {
  const secret = teacherSecret();
  if (!secret) return null;
  const v = await signPilotCookie(teacherId, secret);
  return `${TEACHER_COOKIE}=${v}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${PILOT_COOKIE_MAX_AGE}`;
}

/** The teacher id in a valid signed cookie, or null. Does not touch the database. */
export async function teacherIdFromRequest(req: Request): Promise<string | null> {
  const secret = teacherSecret();
  const raw = cookieValue(req.headers.get("cookie"), TEACHER_COOKIE);
  if (!secret || !raw) return null;
  return verifyPilotCookie(raw, secret);
}

export async function teacherFromRequest(req: Request): Promise<Teacher | null> {
  const id = await teacherIdFromRequest(req);
  return id ? teacherById(id) : null;
}
