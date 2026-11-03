import { defineConfig } from "vitest/config";
import path from "node:path";

export default defineConfig({
  test: { environment: "node", env: { AI_PROVIDER: "sarvam" }, // legacy suites test Sarvam mode; free-mode tests set AI_PROVIDER themselves
     include: ["**/*.test.ts"], exclude: ["node_modules", ".next"] },
  resolve: { alias: { "@": path.resolve(__dirname, ".") } },
});
