import { describe, expect, it } from "vitest";
import { GET, POST } from "./route";

const jpeg = (n: number) => new Uint8Array([0xff, 0xd8, 0xff, ...new Array(n).fill(7)]);
const post = (body: Uint8Array, type = "image/jpeg") => POST(new Request("http://x/api/avatar-frame", { method: "POST", headers: { "content-type": type, "x-forwarded-for": `t${Math.random()}` }, body: body as BodyInit }));

describe("/api/avatar-frame", () => {
  it("204 before a capture, then stores the first valid upload only", async () => {
    delete process.env.DATABASE_URL;
    expect((await GET()).status).toBe(204);
    expect((await post(jpeg(10))).status).toBe(413); // too small to be a real frame
    expect((await post(jpeg(3000), "image/png")).status).toBe(415);
    expect((await post(new Uint8Array(3000).fill(1))).status).toBe(400); // not a JPEG
    expect(await (await post(jpeg(3000))).json()).toEqual({ stored: true });
    expect(await (await post(jpeg(4000))).json()).toEqual({ stored: false });
    const res = await GET();
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toBe("image/jpeg");
    expect((await res.arrayBuffer()).byteLength).toBe(3003);
  });
});
