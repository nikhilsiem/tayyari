// "Authorization: Bearer <ADMIN_TOKEN>" check for the owner's routes.
import { timingSafeEqual } from "node:crypto";

export function isAdmin(req: Request): boolean {
  const token = process.env.ADMIN_TOKEN;
  const given = (req.headers.get("authorization") ?? "").replace(/^Bearer\s+/i, "");
  if (!token || !given) return false;
  const a = Buffer.from(given);
  const b = Buffer.from(token);
  return a.length === b.length && timingSafeEqual(a, b);
}
