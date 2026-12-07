// Who is asking, as the raw id behind the per-teacher student hash (memory, dashboard, flags, homework):
// a signed-in phone account first, then the pilot access code, then the device's opaque id, then the IP.
import { sessionFrom } from "../session-token";
import { accountStudentKey } from "./accounts";
import { studentCode } from "./pilot";
import { clientIp } from "./http";

export async function rawStudentId(req: Request): Promise<string> {
  const s = await sessionFrom(req);
  if (s?.status === "ok") return accountStudentKey(s.accountId);
  return studentCode(req) ?? req.headers.get("x-vigya-student")?.slice(0, 64) ?? clientIp(req);
}

/** Accounts are required to use the paid routes (set ACCOUNTS_REQUIRED=1 once OTP sending works). */
export const accountsRequired = () => process.env.ACCOUNTS_REQUIRED === "1";
