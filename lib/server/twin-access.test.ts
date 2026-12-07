import { beforeEach, describe, expect, it } from "vitest";
import { POST as create } from "../../app/api/teachers/route";
import { POST as access } from "../../app/api/teachers/[id]/access/route";
import { POST as join } from "../../app/api/teachers/[id]/join/route";
import { POST as ask } from "../../app/api/teachers/[id]/ask/route";
import { GET as list } from "../../app/api/teachers/route";
import { resetRateLimits } from "./http";
import { resetInboxForTests } from "./teacher-inbox";
import { resetTeacherStoreForTests } from "./teachers";
import { DEFAULT_FACE_BOXES } from "../teachers";

const PNG = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==";
const body = { name: "Verma Ma'am", gender: "female", tagline: "Chemistry", subjects: ["chemistry"], style: "", voiceId: "lakshmi", mouth: DEFAULT_FACE_BOXES.mouth, eyes: DEFAULT_FACE_BOXES.eyes, portrait: PNG, consent: true };
const ctx = (id: string) => ({ params: Promise.resolve({ id }) });
const req = (url: string, init: { method?: string; body?: unknown; headers?: Record<string, string> } = {}) =>
  new Request(`http://localhost${url}`, {
    method: init.method ?? "GET",
    headers: { "content-type": "application/json", "x-forwarded-for": "10.2.0.1", ...(init.headers ?? {}) },
    body: init.body === undefined ? undefined : JSON.stringify(init.body),
  });

beforeEach(() => {
  delete process.env.DATABASE_URL;
  delete process.env.TEACHERS_AUTO_LIST;
  resetRateLimits();
  resetTeacherStoreForTests();
  resetInboxForTests();
});

describe("whose AI it is", () => {
  it("requires a declaration on create", async () => {
    expect((await (await create(req("/api/teachers", { method: "POST", body }))).json()).error).toBe("declaration_required");
    expect((await create(req("/api/teachers", { method: "POST", body: { ...body, declaration: { kind: "permission", from: "" } } }))).status).toBe(400);
    expect((await create(req("/api/teachers", { method: "POST", body: { ...body, declaration: { kind: "permission", from: "Anita Verma" } } }))).status).toBe(201);
  });
});

describe("batch-only teachers", () => {
  it("needs the join code; a new code locks out old joins; the owner always gets in", async () => {
    process.env.TEACHERS_AUTO_LIST = "1";
    const made = await (await create(req("/api/teachers", { method: "POST", body: { ...body, declaration: { kind: "self" } } }))).json();
    const id = made.teacher.id as string;
    const key = made.editKey as string;

    const on = await access(req(`/api/teachers/${id}/access`, { method: "POST", headers: { "x-edit-key": key }, body: { batchOnly: true } }), ctx(id));
    const { joinCode } = await on.json();
    expect(joinCode).toMatch(/^[A-Z2-9]{6}$/);
    expect(on.headers.get("set-cookie")).toContain(`br_b_${id}=`); // the teacher's own browser joins

    // Hidden from the public list.
    expect(((await (await list(req("/api/teachers"))).json()).teachers as { id: string }[]).some((t) => t.id === id)).toBe(false);

    // A student without the code cannot ask.
    const q = { method: "POST", body: { question: "What is a mole?" } };
    expect((await ask(req(`/api/teachers/${id}/ask`, q), ctx(id))).status).toBe(403);
    expect((await join(req(`/api/teachers/${id}/join`, { method: "POST", body: { code: "WRONG1" } }), ctx(id))).status).toBe(403);
    const ok = await join(req(`/api/teachers/${id}/join`, { method: "POST", body: { code: joinCode.toLowerCase() } }), ctx(id));
    expect(ok.status).toBe(200);
    const cookie = ok.headers.get("set-cookie")!.split(";")[0]!;
    expect((await ask(req(`/api/teachers/${id}/ask`, { ...q, headers: { cookie } }), ctx(id))).status).toBe(200);

    // New code: the old cookie stops working; the edit key still does.
    await access(req(`/api/teachers/${id}/access`, { method: "POST", headers: { "x-edit-key": key }, body: { batchOnly: true } }), ctx(id));
    expect((await ask(req(`/api/teachers/${id}/ask`, { ...q, headers: { cookie } }), ctx(id))).status).toBe(403);
    expect((await ask(req(`/api/teachers/${id}/ask`, { ...q, headers: { "x-edit-key": key } }), ctx(id))).status).toBe(200);

    // Open again: anyone.
    await access(req(`/api/teachers/${id}/access`, { method: "POST", headers: { "x-edit-key": key }, body: { batchOnly: false } }), ctx(id));
    expect((await ask(req(`/api/teachers/${id}/ask`, q), ctx(id))).status).toBe(200);
  });

  it("only the owner can change access", async () => {
    const made = await (await create(req("/api/teachers", { method: "POST", body: { ...body, declaration: { kind: "self" } } }))).json();
    expect((await access(req(`/api/teachers/${made.teacher.id}/access`, { method: "POST", headers: { "x-edit-key": "nope" }, body: { batchOnly: true } }), ctx(made.teacher.id))).status).toBe(404);
  });
});
