// Sentry in the Edge middleware. Inactive without NEXT_PUBLIC_SENTRY_DSN.
import * as Sentry from "@sentry/nextjs";
import { baseOptions } from "./lib/sentry-options";

Sentry.init(baseOptions);
