import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  // Docker builds set NEXT_OUTPUT=standalone (a self-contained server.js); Vercel builds leave it unset.
  ...(process.env.NEXT_OUTPUT === "standalone" ? { output: "standalone" as const } : {}),
  // Curriculum JSON is read from disk at runtime by retrieval and practice mode.
  outputFileTracingIncludes: {
    "/api/chat": ["./content/**"],
    "/practice": ["./content/**"],
  },
};

export default nextConfig;
