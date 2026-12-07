// A teacher's phone account manages their AI teachers from any device; the edit key keeps working.
import { beforeEach, describe, expect, it } from "vitest";
import { POST as create } from "@/app/api/teachers/route";
import { GET as getOne, PATCH as patchOne } from "@/app/api/teachers/[id]/route";
import { POST as claim } from "@/app/api/teachers/[id]/claim/route";
import { GET as stats } from "@/app/api/teachers/[id]/stats/route";
import { GET as mine } from "@/app/api/auth/teachers/route";
import { DELETE as meDelete } from "@/app/api/auth/me/route";
import { resetRateLimits } from "./http";
import { findOrCreateAccount, resetAccountsForTests, updateProfile } from "./accounts";
import { resetTeacherStoreForTests } from "./teachers";
import { DEFAULT_FACE_BOXES } from "../teachers";
import { authSecret, SESSION_COOKIE, signSession } from "../session-token";

const PNG = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==";
const body = (name: string) => ({
  name, gender: "male", tagline: "Physics", subjects: ["physics"], style: "Examples first.", voiceId: "rahulmehta",
  mouth: DEFAULT_FACE_BOXES.mouth, eyes: DEFAULT_FACE_BOXES.eyes, portrait: PNG, notes: "# Friction\n\nmu N.", consent: true, declaration: { kind: "self" },
});
const year = new Date().getFullYear();
let ip = 0;

beforeEach(() => {
  delete process.env.DATABASE_URL;
  resetRateLimits();
  resetAccountsForTests();
  resetTeacherStoreForTests();
  ip++;
});

async function account(phone: string, role: "teacher" | "student"): Promise<{ id: string; cookie: string }> {
  const a = await findOrCreateAccount(phone);
  await updateProfile(a.id, { name: "Sharma", role, birthYear: year - 35, adultConfirmed: false });
  const v = await signSession({ accountId: a.id, status: "ok", expires: Date.now() + 60_000 }, authSecret()!);
  return { id: a.id, cookie: `${SESSION_COOKIE}=${v}` };
}
function req(url: string, opts: { cookie?: string; key?: string; method?: string; body?: unknown } = {}) {
  const h: Record<string, string> = { "content-type": "application/json", "x-forwarded-for": `10.1.0.${ip}` };
  if (opts.cookie) h.cookie = opts.cookie;
  if (opts.key) h["x-edit-key"] = opts.key;
  return new Request(`http://x${url}`, { method: opts.method ?? (opts.body ? "POST" : "GET"), headers: h, body: opts.body ? JSON.stringify(opts.body) : undefined });
}
const ctx = (id: string) => ({ params: Promise.resolve({ id }) });

describe("teachers on a phone account", () => {
  it("a teacher created while signed in opens on any device without the key", async () => {
    const t = await account("+919876543210", "teacher");
    const res = await create(req("/api/teachers", { cookie: t.cookie, body: body("Sharma Sir") }));
    const { teacher } = (await res.json()) as { teacher: { id: string } };
    expect(await (await mine(req("/api/auth/teachers", { cookie: t.cookie }))).json()).toMatchObject({ teachers: [{ id: teacher.id }] });
    // "Another device": only the cookie.
    const own = await getOne(req(`/x`, { cookie: t.cookie, key: "account" }), ctx(teacher.id));
    expect(await own.json()).toMatchObject({ teacher: { id: teacher.id, notes: "# Friction\n\nmu N." } });
    expect((await stats(req(`/x?days=1`, { cookie: t.cookie, key: "account" }), ctx(teacher.id))).status).toBe(200);
    expect((await patchOne(req(`/x`, { cookie: t.cookie, key: "account", method: "PATCH", body: { tagline: "JEE physics" } }), ctx(teacher.id))).status).toBe(200);
    // Without the cookie, "account" is just a wrong key.
    expect((await getOne(req(`/x`, { key: "account" }), ctx(teacher.id))).status).toBe(404);
  });

  it("other accounts and student accounts get nothing", async () => {
    const owner = await account("+919876543210", "teacher");
    const other = await account("+919123456780", "teacher");
    const student = await account("+918123456780", "student");
    const { teacher } = (await (await create(req("/api/teachers", { cookie: owner.cookie, body: body("Sharma Sir") }))).json()) as { teacher: { id: string } };
    for (const c of [other.cookie, student.cookie]) {
      expect((await getOne(req(`/x`, { cookie: c, key: "account" }), ctx(teacher.id))).status).toBe(404);
      expect((await stats(req(`/x`, { cookie: c, key: "account" }), ctx(teacher.id))).status).toBe(404);
    }
    expect(await (await mine(req("/x", { cookie: student.cookie }))).json()).toEqual({ teachers: [] });
  });

  it("a teacher made with only the key is claimed once, by proving the key", async () => {
    const { teacher, editKey } = (await (await create(req("/api/teachers", { body: body("Verma Ma'am") }))).json()) as { teacher: { id: string }; editKey: string };
    const a = await account("+919876543210", "teacher");
    const b = await account("+919123456780", "teacher");
    expect((await claim(req("/x", { cookie: a.cookie, key: "wrong-key-123456789", method: "POST" }), ctx(teacher.id))).status).toBe(404);
    expect((await claim(req("/x", { key: editKey, method: "POST" }), ctx(teacher.id))).status).toBe(401);
    expect((await claim(req("/x", { cookie: a.cookie, key: editKey, method: "POST" }), ctx(teacher.id))).status).toBe(200);
    expect((await claim(req("/x", { cookie: b.cookie, key: editKey, method: "POST" }), ctx(teacher.id))).status).toBe(409);
    expect((await getOne(req(`/x`, { cookie: a.cookie, key: "account" }), ctx(teacher.id))).status).toBe(200);
    // The key still works on the device that has it.
    expect((await getOne(req(`/x`, { key: editKey }), ctx(teacher.id))).status).toBe(200);
  });

  it("deleting the account leaves the teacher, manageable by its key", async () => {
    const a = await account("+919876543210", "teacher");
    const { teacher, editKey } = (await (await create(req("/api/teachers", { cookie: a.cookie, body: body("Sharma Sir") }))).json()) as { teacher: { id: string }; editKey: string };
    await meDelete(req("/x", { cookie: a.cookie, method: "DELETE" }));
    expect((await getOne(req(`/x`, { cookie: a.cookie, key: "account" }), ctx(teacher.id))).status).toBe(404);
    expect((await getOne(req(`/x`, { key: editKey }), ctx(teacher.id))).status).toBe(200);
  });
});
