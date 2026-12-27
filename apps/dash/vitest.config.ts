import { resolve } from "node:path";

import { defineConfig } from "vitest/config";

// Dedicated test config kept separate from vite.config.ts on purpose: the app
// build pulls in the React fast-refresh plugin and the bundle analyzer, whose
// transforms don't run under the test runner's SSR pipeline. Tests only need
// JSX (handled by esbuild), a jsdom DOM, and the "@" path alias.
export default defineConfig({
  resolve: {
    alias: {
      "@": resolve(__dirname, "./src"),
    },
  },
  esbuild: {
    jsx: "automatic",
  },
  test: {
    globals: true,
    environment: "jsdom",
    include: ["src/**/*.{test,spec}.{ts,tsx}"],
    // Some tests render a complete form, which takes seconds on a busy machine.
    testTimeout: 20_000,
    // One of them loads the editor before its tests.
    hookTimeout: 60_000,
  },
});
