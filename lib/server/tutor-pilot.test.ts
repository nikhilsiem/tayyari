import { beforeEach, describe, expect, it } from "vitest";
import { POST as create } from "../../app/api/teachers/route";
import { POST as settings } from "../../app/api/teachers/[id]/settings/route";
import { GET as inboxGET, POST as inboxPOST } from "../../app/api/teachers/[id]/inbox/route";
import { GET as repliesGET } from "../../app/api/teachers/[id]/replies/route";
import { POST as adminTeachers } from "../../app/api/admin/teachers/route";
import { addThread, canKeepImage, getThread, resetInboxForTests } from "./teacher-inbox";
import { resetKnowledgeForTests, listCards } from "./teacher-knowledge";
import { getPortrait, getTeacher, ownerTeacher, resetTeacherStoreForTests } from "./teachers";
import { resetRateLimits } from "./http";
import { studentHash } from "./teacher-stats";
import { FULL_ANSWER_REQUEST, heldReply, PHOTO_QUESTION, questionAbout, shouldHold, storedAnswer } from "../hold";
import { buildMessages } from "../prompts";
import { parseTeacherInput, teacherInitials, TRIAL_DAYS } from "../teachers";
import { SPEAK_MARKER } from "../types";

const body = { name: "Sharma Sir", gender: "male", tagline: "Physics", subjects: ["physics"], style: "", voiceId: "vinod", consent: true, declaration: { kind: "self" } };
const ctx = (id: string) => ({ params: Promise.resolve({ id }) });
const req = (url: string, init: { method?: string; body?: unknown; headers?: Record<string, string> } = {}) =>
  new Request(`http://localhost${url}`, {
    method: init.method ?? "GET",
    headers: { "content-type": "application/json", "x-forwarded-for": "10.3.0.1", ...(init.headers ?? {}) },
    body: init.body === undefined ? undefined : JSON.stringify(init.body),
  });

beforeEach(() => {
  delete process.env.DATABASE_URL;
  resetRateLimits();
  resetTeacherStoreForTests();
  resetInboxForTests();
  resetKnowledgeForTests();
});

describe("photo-optional teachers", () => {
  it("creates a teacher with no photo, shown by initials", async () => {
    const r = await create(req("/api/teachers", { method: "POST", body }));
    expect(r.status).toBe(201);
    const { teacher } = await r.json();
    expect(teacher).toMatchObject({ portrait: "", noPortrait: true });
    expect(await getPortrait(teacher.id)).toBeNull();
    expect(teacherInitials("Sharma Sir")).toBe("SS");
    expect(teacherInitials("Dr. Anita Verma")).toBe("AV");
    expect(teacherInitials("Kavya")).toBe("KA");
  });

  it("still rejects a bad photo", () => {
    expect(parseTeacherInput({ ...body, portrait: "http://example.com/x.png" })).toBe("invalid_portrait");
  });
});

describe("training wheels and the trial", () => {
  it("new teachers start with 'check when unsure', hints first and a 30-day trial; the teacher can change it", async () => {
    const { teacher, editKey } = await (await create(req("/api/teachers", { method: "POST", body }))).json();
    expect(teacher).toMatchObject({ answerMode: "unsure", hintsFirst: true });
    expect(teacher.planInfo).toBeUndefined(); // the plan is not public
    const own = await ownerTeacher(teacher.id, editKey);
    expect(own!.planInfo.plan).toBe("trial");
    const days = (Date.parse(own!.planInfo.trialEndsAt!) - Date.now()) / 86_400_000;
    expect(Math.round(days)).toBe(TRIAL_DAYS);

    expect((await settings(req(`/api/teachers/${teacher.id}/settings`, { method: "POST", body: { answerMode: "all" } }), ctx(teacher.id))).status).toBe(404); // owner only
    const ok = await settings(req(`/api/teachers/${teacher.id}/settings`, { method: "POST", headers: { "x-edit-key": editKey }, body: { answerMode: "all", hintsFirst: false } }), ctx(teacher.id));
    expect(await ok.json()).toEqual({ settings: { answerMode: "all", hintsFirst: false } });
    expect(await getTeacher(teacher.id)).toMatchObject({ answerMode: "all" });
    expect((await settings(req(`/api/teachers/${teacher.id}/settings`, { method: "POST", headers: { "x-edit-key": editKey }, body: { answerMode: "later" } }), ctx(teacher.id))).status).toBe(400);
  });

  it("the admin records a batch plan after a UPI payment", async () => {
    process.env.ADMIN_TOKEN = "admin-secret-123";
    const { teacher, editKey } = await (await create(req("/api/teachers", { method: "POST", body }))).json();
    const post = (b: unknown, token = "admin-secret-123") => adminTeachers(req("/api/admin/teachers", { method: "POST", headers: { authorization: `Bearer ${token}` }, body: b }));
    expect((await post({ id: teacher.id, plan: "batch" }, "wrong")).status).toBe(401);
    expect((await post({ id: teacher.id, plan: "gold" })).status).toBe(400);
    const r = await post({ id: teacher.id, plan: "batch", price: 999, paidUntil: "2027-02-15" });
    expect((await r.json()).plan).toMatchObject({ plan: "batch", price: 999, paidUntil: "2027-02-15T00:00:00.000Z" });
    expect((await ownerTeacher(teacher.id, editKey))!.planInfo.plan).toBe("batch");
    delete process.env.ADMIN_TOKEN;
  });

  it("holds answers by mode; greetings are never held", () => {
    expect(shouldHold("send", "syllabus", "What is the moment of inertia of a ring?", false)).toBe(false);
    expect(shouldHold("unsure", "own", "What is the moment of inertia of a ring?", false)).toBe(false);
    expect(shouldHold("unsure", "syllabus", "What is the moment of inertia of a ring?", false)).toBe(true);
    expect(shouldHold("unsure", "check", "What is the moment of inertia of a ring?", false)).toBe(true);
    expect(shouldHold("all", "own", "What is the moment of inertia of a ring?", false)).toBe(true);
    expect(shouldHold("all", "syllabus", "thanks sir", false)).toBe(false);
    expect(shouldHold("all", "syllabus", "Ok thank you ma'am 🙏", false)).toBe(false);
    expect(shouldHold("all", "syllabus", "धन्यवाद", false)).toBe(false);
    // Short doubts are doubts: in "check every answer" they wait for the tutor too.
    expect(shouldHold("all", "syllabus", "बल क्या है?", false)).toBe(true);
    expect(shouldHold("all", "syllabus", "solve 2x+3=7", false)).toBe(true);
    expect(shouldHold("all", "syllabus", "what is force?", false)).toBe(true);
    expect(shouldHold("all", "syllabus", "", true)).toBe(true); // a photo of a question: held, and the inbox keeps the photo
    expect(shouldHold("all", "syllabus", "Why is this wrong? See my working", true)).toBe(true);
    expect(shouldHold(undefined, "check", "What is the moment of inertia of a ring?", false)).toBe(false); // older teachers
    expect(heldReply("Sharma Sir", "en-IN", false)).toContain(SPEAK_MARKER);
    expect(heldReply("Sharma Sir", "hi-IN", true)).toMatch(/Sharma Sir को भेज दिया/);
  });

  it("a held answer reaches the student only when the teacher approves it; a corrected one arrives as the teacher's reply", async () => {
    const { teacher, editKey } = await (await create(req("/api/teachers", { method: "POST", body }))).json();
    const student = studentHash(teacher.id, "dev-held");
    const a = await addThread(teacher.id, { kind: "held", student, question: "Unit of power?", answer: "The watt." });
    const b = await addThread(teacher.id, { kind: "held", student, question: "Unit of work?", answer: "The watt." });
    const box = await (await inboxGET(req(`/api/teachers/${teacher.id}/inbox`, { headers: { "x-edit-key": editKey } }), ctx(teacher.id))).json();
    expect(box.held.map((t: { id: string }) => t.id)).toEqual([a!.id, b!.id]);
    const mine = async () => (await (await repliesGET(req(`/api/teachers/${teacher.id}/replies?unseen=1`, { headers: { "x-vigya-student": "dev-held" } }), ctx(teacher.id))).json()).replies;
    expect(await mine()).toEqual([]); // nothing until the teacher acts

    const act = (id: string, action: string, text = "") =>
      inboxPOST(req(`/api/teachers/${teacher.id}/inbox`, { method: "POST", headers: { "x-edit-key": editKey }, body: { id, action, text } }), ctx(teacher.id));
    expect((await act(a!.id, "approve")).status).toBe(200);
    expect((await act(b!.id, "correct", "The joule. The watt is the unit of power.")).status).toBe(200);
    const got = await mine();
    expect(got).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ question: "Unit of power?", kind: "checked", reply: "The watt." }),
        expect.objectContaining({ question: "Unit of work?", kind: "reply", reply: expect.stringMatching(/joule/) }),
      ]),
    );
    expect((await listCards(teacher.id)).map((c) => c.source).sort()).toEqual(["approved", "correction"]);
  });

  it("a held answer cannot be dismissed or approved empty: the student would wait for ever", async () => {
    const { teacher, editKey } = await (await create(req("/api/teachers", { method: "POST", body }))).json();
    const student = studentHash(teacher.id, "dev-wait");
    const h = await addThread(teacher.id, { kind: "held", student, question: "Unit of charge?", answer: "The coulomb." });
    const ask = await addThread(teacher.id, { kind: "ask", student, question: "Can you explain Gauss's law?" });
    const act = async (id: string, action: string, text = "") => {
      const r = await inboxPOST(req(`/api/teachers/${teacher.id}/inbox`, { method: "POST", headers: { "x-edit-key": editKey }, body: { id, action, text } }), ctx(teacher.id));
      return { status: r.status, body: await r.json() };
    };
    expect(await act(h!.id, "dismiss")).toEqual({ status: 400, body: expect.objectContaining({ error: "held_cannot_be_dismissed" }) });
    expect(await act(ask!.id, "approve")).toEqual({ status: 400, body: expect.objectContaining({ error: "nothing_to_approve" }) });
    const box = await (await inboxGET(req(`/api/teachers/${teacher.id}/inbox`, { headers: { "x-edit-key": editKey } }), ctx(teacher.id))).json();
    expect(box.held.map((t: { id: string }) => t.id)).toEqual([h!.id]); // still waiting for the tutor
    expect((await act(ask!.id, "dismiss")).status).toBe(200); // an ask the tutor chooses to skip is allowed
  });

  it("settles a thread once: a second approve or a later reply is refused, and the student's view stays", async () => {
    const { teacher, editKey } = await (await create(req("/api/teachers", { method: "POST", body }))).json();
    const student = studentHash(teacher.id, "dev-once");
    const h = await addThread(teacher.id, { kind: "held", student, question: "Unit of charge?", answer: "The coulomb." });
    const act = async (action: string, text = "") =>
      (await inboxPOST(req(`/api/teachers/${teacher.id}/inbox`, { method: "POST", headers: { "x-edit-key": editKey }, body: { id: h!.id, action, text } }), ctx(teacher.id))).status;
    expect(await act("approve")).toBe(200);
    expect(await act("approve")).toBe(409);
    expect(await act("reply", "Actually, something else")).toBe(409);
    expect((await getThread(teacher.id, h!.id))!).toMatchObject({ status: "approved", reply: "" });
  });

  it("a repeat of the question after the tutor acted is a new thread, and never rewrites the settled one", async () => {
    const { teacher, editKey } = await (await create(req("/api/teachers", { method: "POST", body }))).json();
    const student = studentHash(teacher.id, "dev-repeat");
    const first = await addThread(teacher.id, { kind: "held", student, question: "Unit of charge?", answer: "The coulomb." });
    await inboxPOST(req(`/api/teachers/${teacher.id}/inbox`, { method: "POST", headers: { "x-edit-key": editKey }, body: { id: first!.id, action: "approve" } }), ctx(teacher.id));
    const again = await addThread(teacher.id, { kind: "held", student, question: "Unit of charge?", answer: "Something unchecked." });
    expect(again!.id).not.toBe(first!.id);
    expect((await getThread(teacher.id, first!.id))!).toMatchObject({ status: "approved", answer: "The coulomb." });
    // Before the tutor acts, a quick resend is still one thread.
    const resend = await addThread(teacher.id, { kind: "held", student, question: "Unit of charge?", answer: "Newer draft." });
    expect(resend!.id).toBe(again!.id);
  });

  it("keeps the photo and the earlier turns of a held question, so the tutor checks what the student saw", async () => {
    const { teacher, editKey } = await (await create(req("/api/teachers", { method: "POST", body }))).json();
    const photo = "data:image/jpeg;base64," + "A".repeat(2000);
    await addThread(teacher.id, { kind: "held", student: studentHash(teacher.id, "dev-photo"), question: PHOTO_QUESTION, answer: "θ = 45°", image: photo, context: "Student: what is the range?\nAI: Hint: R = u² sin 2θ / g" });
    await addThread(teacher.id, { kind: "held", student: studentHash(teacher.id, "dev-bad"), question: "x", answer: "y", image: "javascript:alert(1)" });
    const box = await (await inboxGET(req(`/api/teachers/${teacher.id}/inbox`, { headers: { "x-edit-key": editKey } }), ctx(teacher.id))).json();
    expect(box.held[0]).toMatchObject({ question: PHOTO_QUESTION, image: photo, context: expect.stringContaining("Hint: R") });
    expect(box.held[1].image).toBe(""); // only a JPEG or PNG data URL is kept
  });

  it("never merges two photo questions, clears the photo once the tutor acts, and the banner's count call carries no photos", async () => {
    const { teacher, editKey } = await (await create(req("/api/teachers", { method: "POST", body }))).json();
    const student = studentHash(teacher.id, "dev-two-photos");
    const p1 = "data:image/jpeg;base64," + "A".repeat(500);
    const p2 = "data:image/jpeg;base64," + "B".repeat(500);
    const a = await addThread(teacher.id, { kind: "held", student, question: PHOTO_QUESTION, answer: "Answer to photo 1", image: p1 });
    const b = await addThread(teacher.id, { kind: "held", student, question: PHOTO_QUESTION, answer: "Answer to photo 2", image: p2 });
    expect(b!.id).not.toBe(a!.id);
    // The chat route holds a photo only when the inbox can keep it (else it is answered at once and listed for review).
    expect(canKeepImage(p1)).toBe(true);
    expect(canKeepImage("data:image/jpeg;base64," + "A".repeat(1_300_000))).toBe(false);
    expect(canKeepImage("data:image/gif;base64,AAAA")).toBe(false);
    expect((await getThread(teacher.id, a!.id))!).toMatchObject({ image: p1, answer: "Answer to photo 1" });
    expect((await getThread(teacher.id, b!.id))!).toMatchObject({ image: p2, answer: "Answer to photo 2" });
    const counts = await (await inboxGET(req(`/api/teachers/${teacher.id}/inbox?counts=1`, { headers: { "x-edit-key": editKey } }), ctx(teacher.id))).json();
    expect(counts).toEqual({ held: 2, asks: 0 });
    // A one-character correction is a whole answer ("B"), and settling drops the photo.
    const r = await inboxPOST(req(`/api/teachers/${teacher.id}/inbox`, { method: "POST", headers: { "x-edit-key": editKey }, body: { id: a!.id, action: "correct", text: "B" } }), ctx(teacher.id));
    expect(r.status).toBe(200);
    expect((await getThread(teacher.id, a!.id))!).toMatchObject({ status: "corrected", reply: "B", image: "" });
  });

  it("reads 'show me the full solution' as the question before it, and stores the written answer without its spoken copy", () => {
    const msgs = [
      { role: "user", content: "A ball is thrown at 20 m/s at 30 degrees. Find the range." },
      { role: "assistant", content: "Hint: R = u² sin 2θ / g" },
      { role: "user", content: FULL_ANSWER_REQUEST },
    ];
    expect(questionAbout(msgs)).toBe(msgs[0]!.content);
    expect(questionAbout([{ role: "user", content: FULL_ANSWER_REQUEST }])).toBe(FULL_ANSWER_REQUEST);
    expect(questionAbout(msgs.slice(0, 1))).toBe(msgs[0]!.content);
    expect(storedAnswer(`**Final answer: 34.6 m**\n${SPEAK_MARKER}\nThirty four point six metres.`, false)).toBe("**Final answer: 34.6 m**");
    expect(storedAnswer(`Thirty four point six metres.\n${SPEAK_MARKER}`, true)).toBe("Thirty four point six metres.");
  });

  it("puts the hints-first rule in the prompt only when the teacher turned it on", () => {
    const r = { messages: [{ role: "user", content: "Solve: a ball is thrown at 20 m/s at 30 degrees. Find the range." }], language: "en-IN", mode: "text" } as never;
    const teacher = { name: "Sharma Sir", gender: "male" as const, subjects: ["physics" as const], style: "" };
    expect(buildMessages(r, [], { teacher, hintsFirst: true })[0]!.content).toMatch(/HINT FIRST \(Sharma Sir's rule/);
    expect(buildMessages(r, [], { teacher })[0]!.content).not.toMatch(/HINT FIRST/);
  });
});
