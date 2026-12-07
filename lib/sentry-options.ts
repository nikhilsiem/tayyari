// Shared Sentry settings for the browser, the Node server and the Edge middleware.
// Privacy first (students are often minors): no IP addresses or cookies, no request bodies, no query strings
// (a spoken sentence travels in /api/tts/stream?text=), no breadcrumbs of what was typed, and phone numbers or
// long digit runs are masked in messages. Errors only, plus a 10% sample of traces. No session replay.
import type { ErrorEvent, EventHint, NodeOptions } from "@sentry/nextjs";

type TransactionEvent = Parameters<NonNullable<NodeOptions["beforeSendTransaction"]>>[0];

export const SENTRY_DSN = process.env.NEXT_PUBLIC_SENTRY_DSN;

const PHONE = /(\+?91[\s-]?)?[6-9]\d{4}[\s-]?\d{5}\b/g;
const mask = (s: string) => s.replace(PHONE, "[phone]").replace(/\b\d{6}\b/g, "[code]");
const stripQuery = (u: string) => u.split("?")[0]!;

export function scrub(event: ErrorEvent, _hint?: EventHint): ErrorEvent | null {
  if (event.request) {
    delete event.request.data;
    delete event.request.cookies;
    delete event.request.query_string;
    if (event.request.headers) event.request.headers = { "user-agent": event.request.headers["user-agent"] ?? "" };
    if (event.request.url) event.request.url = stripQuery(event.request.url);
  }
  delete event.user;
  if (event.message) event.message = mask(event.message);
  for (const ex of event.exception?.values ?? []) if (ex.value) ex.value = mask(ex.value);
  event.breadcrumbs = (event.breadcrumbs ?? [])
    .filter((b) => b.category !== "ui.input" && b.category !== "console")
    .map((b) => ({ ...b, message: b.message ? mask(b.message) : b.message, data: b.data?.url ? { ...b.data, url: stripQuery(String(b.data.url)) } : b.data }));
  return event;
}

export const baseOptions = {
  dsn: SENTRY_DSN,
  enabled: !!SENTRY_DSN,
  environment: process.env.NEXT_PUBLIC_VERCEL_ENV ?? process.env.VERCEL_ENV ?? "development",
  sendDefaultPii: false,
  tracesSampleRate: 0.1,
  beforeSend: scrub,
  beforeSendTransaction: (e: TransactionEvent): TransactionEvent => {
    if (e.request) {
      if (e.request.url) e.request.url = stripQuery(e.request.url);
      delete e.request.query_string;
      delete e.request.data;
    }
    return e;
  },
};
