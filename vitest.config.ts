/**
 * Vitest configuration.
 *
 * Environment: jsdom — gives components access to window, document, etc.
 * css: false    — SCSS modules return {} in tests; we test logic, not class names.
 * setupFiles    — runs src/test/setup.ts before every test file.
 *
 * Coverage (npm run test:coverage):
 *   Provider: v8 (built into Node — no extra binary needed)
 *   Scope:    src/features/** only — excludes mocks, test helpers, index re-exports
 */
import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  // Statically replace import.meta.env tokens that bookingApi.ts reads at module load.
  // .env.development is not loaded in Vitest's "test" mode; define provides the values.
  define: {
    "import.meta.env.VITE_API_BASE_URL": JSON.stringify("http://localhost:3001/api/v1"),
  },
  test: {
    environment: "jsdom",
    setupFiles: ["./src/test/setup.ts"],
    include: ["src/**/*.test.{ts,tsx}"],
    css: false,
    coverage: {
      provider: "v8",
      include: ["src/features/**/*.{ts,tsx}"],
      exclude: [
        "src/features/**/*.test.{ts,tsx}",
        "src/features/**/index.ts",
      ],
    },
  },
});
