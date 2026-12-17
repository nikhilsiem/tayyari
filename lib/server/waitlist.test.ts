import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { setSqlForTests, type Sql } from "./db";
import { resetRateLimits } from "./http";
import { parseContact, parseWaitlist } from "./waitlist";
import { POST } from "@/app/api/waitlist/route";

const valid = { role: "parent", exam: "neet", language: "ta", price: "149_month", contact: "098765 43210", consent: true, src: "Reddit-JEE!", ref: "abc234" };
const post = (body: unknown) => POST(new Request("http://x/api/waitlist", { method: "POST", body: JSON.stringify(body) }));

beforeEach(() => resetRateLimits());
afterEach(() => {
  setSqlForTests(null);
  delete process.env.DATABASE_URL;
});

describe("parseContact", () => {
  it("normalises Indian mobiles and emails", () => {
    expect(parseContact("+91 98765-43210")).toEqual({ contact: "+919876543210", contactKind: "whatsapp" });
    expect(parseContact("09876543210")?.contact).toBe("+919876543210");
    expect(parseContact("Asha@Example.com")).toEqual({ contact: "asha@example.com", contactKind: "email" });
  });
  it("rejects anything else", () => {
    for (const bad of ["12345", "5876543210", "asha@", "", 42]) expect(parseContact(bad)).toBeNull();
  });
});

describe("parseWaitlist", () => {
  it("cleans tags and requires consent", () => {
    const w = parseWaitlist(valid)!;
    expect(w.src).toBe("reddit-jee");
    expect(w.referredBy).toBe("ABC234");
    expect(parseWaitlist({ ...valid, consent: false })).toBeNull();
  });
  it("refuses under-18 students and unknown values", () => {
    expect(parseWaitlist({ ...valid, role: "minor" })).toBeNull();
    expect(parseWaitlist({ ...valid, price: "10000" })).toBeNull();
  });
});

describe("POST /api/waitlist", () => {
  it("stores the signup and returns a referral code", async () => {
    const log: string[] = [];
    const fake: Sql = async (strings) => {
      const text = strings.join("?");
      log.push(text);
      return text.includes("returning ref_code") ? [{ ref_code: "K7P2QX" }] : [];
    };
    setSqlForTests(fake);
    const res = await post(valid);
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true, refCode: "K7P2QX" });
    expect(log.some((t) => t.includes("create table if not exists beta_waitlist"))).toBe(true);
  });
  it("rejects a bad signup with 400", async () => {
    expect((await post({ ...valid, contact: "nope" })).status).toBe(400);
  });
});
