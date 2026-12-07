// When a paid route refuses for lack of a login, a parent's consent or a pilot code, send the student to the
// screen that fixes it. Returns true when it redirected.
export async function redirectForAuth(res: Response): Promise<boolean> {
  if (res.status !== 401 && res.status !== 403) return false;
  const b = (await res.clone().json().catch(() => ({}))) as { error?: string; teacher?: string };
  // A batch-only teacher: back to their page to enter the join code.
  if (b.error === "batch_only" && b.teacher && /^[a-z0-9-]+$/.test(b.teacher) && typeof window !== "undefined") {
    window.location.assign(`/t/${b.teacher}`);
    return true;
  }
  const to =
    b.error === "login_required" || b.error === "consent_required" || b.error === "profile_required" ? "/login" : b.error === "pilot_required" || b.error === "pilot_inactive" ? "/join" : null;
  if (to && typeof window !== "undefined") window.location.assign(to);
  return !!to;
}
