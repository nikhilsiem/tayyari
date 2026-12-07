import { describe, expect, it } from "vitest";
import { scrub } from "./sentry-options";
import type { ErrorEvent } from "@sentry/nextjs";

describe("Sentry privacy filter", () => {
  it("drops bodies, cookies, query strings, users and typed input; masks phone numbers and codes", () => {
    const e = scrub({
      type: undefined,
      message: "verify failed for 98765 43210 with 123456",
      request: { url: "https://x/api/tts/stream?text=Mera%20naam%20Asha&lang=hi-IN", data: "{\"q\":\"secret\"}", cookies: { br_session: "x" }, query_string: "text=..", headers: { cookie: "x", "user-agent": "UA" } },
      user: { ip_address: "1.2.3.4" },
      exception: { values: [{ type: "Error", value: "otp for +919876543210" }] },
      breadcrumbs: [{ category: "ui.input", message: "typed" }, { category: "fetch", data: { url: "/api/tts/stream?text=hello" } }, { category: "console", message: "log" }],
    } as ErrorEvent)!;
    expect(e.message).toBe("verify failed for [phone] with [code]");
    expect(e.exception!.values![0]!.value).toBe("otp for [phone]");
    expect(e.request).toEqual({ url: "https://x/api/tts/stream", headers: { "user-agent": "UA" } });
    expect(e.user).toBeUndefined();
    expect(e.breadcrumbs).toEqual([{ category: "fetch", data: { url: "/api/tts/stream" }, message: undefined }]);
  });
});
