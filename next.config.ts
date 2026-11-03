import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  // Curriculum JSON is read from disk at runtime by retrieval and practice mode.
  outputFileTracingIncludes: {
    "/api/chat": ["./content/**"],
    "/practice": ["./content/**"],
  },
};

export default nextConfig;
