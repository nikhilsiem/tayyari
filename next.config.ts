import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // WebLLM uses SharedArrayBuffer-free WebGPU paths; no special headers required.
  reactStrictMode: true,
};

export default nextConfig;
