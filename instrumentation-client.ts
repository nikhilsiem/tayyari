// Sentry in the browser (lib/sentry-options.ts: privacy filters). Inactive without NEXT_PUBLIC_SENTRY_DSN.
import * as Sentry from "@sentry/nextjs";
import { baseOptions } from "./lib/sentry-options";

Sentry.init(baseOptions);

export const onRouterTransitionStart = Sentry.captureRouterTransitionStart;
