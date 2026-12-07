// The signed-in phone account, when it is a teacher account in good standing: lets a teacher manage their
// teachers from any device without the private link. Database blips give null (the edit key still works).
import { sessionFrom } from "../session-token";
import { accountState } from "./accounts";

export async function teacherAccountId(req: Request): Promise<string | null> {
  const s = await sessionFrom(req);
  if (!s || s.status !== "ok") return null;
  try {
    const st = await accountState(s.accountId);
    return st && st.status === "ok" && st.account.role === "teacher" ? st.account.id : null;
  } catch (e) {
    console.error("[teacher-auth]", (e as Error).message);
    return null;
  }
}
