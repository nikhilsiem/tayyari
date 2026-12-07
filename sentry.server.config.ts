// Sentry on the Node server (API routes, pages). Inactive without NEXT_PUBLIC_SENTRY_DSN.
import * as Sentry from "@sentry/nextjs";
import { baseOptions } from "./lib/sentry-options";

Sentry.init(baseOptions);
