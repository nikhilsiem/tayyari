import type { NextConfig } from "next";
import { withSentryConfig } from "@sentry/nextjs/config";

const nextConfig: NextConfig = {
  // The dev-mode badge in the corner would show in local demos and screenshots.
  devIndicators: false,
  reactStrictMode: true,
  // Docker builds set NEXT_OUTPUT=standalone (a self-contained server.js); Vercel builds leave it unset.
  ...(process.env.NEXT_OUTPUT === "standalone" ? { output: "standalone" as const } : {}),
  // Curriculum JSON is read from disk at runtime by retrieval and practice mode.
  outputFileTracingIncludes: {
    "/api/chat": ["./content/**"],
    "/practice": ["./content/**"],
  },
};

// Sentry: uploads source maps only when SENTRY_AUTH_TOKEN is set (Vercel); otherwise it only wires the SDK in.
export default withSentryConfig(nextConfig, {
  org: "fixproof-gr",
  project: "tayyari",
  authToken: process.env.SENTRY_AUTH_TOKEN,
  silent: !process.env.CI,
  sourcemaps: { disable: !process.env.SENTRY_AUTH_TOKEN, deleteSourcemapsAfterUpload: true },
  telemetry: false,
  // No managed tunnel: on Vercel it generates an untyped app/sentry-tunnel/route.js that fails the type check.
  tunnelRoute: false,
});
