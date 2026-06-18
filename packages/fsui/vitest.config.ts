import { fileURLToPath } from "node:url";

import { defineConfig } from "vitest/config";

// Registry source imports through the "@/" alias that only resolves in the
// consumer app. The modules under test reach into fscommon only for pure
// helpers (slugToTitle), so map that barrel to its utils module to avoid
// pulling the UI-component barrel (which needs shadcn "@/components/ui").
const resolve = (p: string) => fileURLToPath(new URL(p, import.meta.url));

export default defineConfig({
  resolve: {
    alias: {
      "@/components/fsui/fscommon": resolve("./src/fscommon/utils.ts"),
      "@/components/fsui": resolve("./src"),
    },
  },
  test: {
    environment: "node",
    include: ["src/**/*.test.{ts,tsx}", "scripts/**/*.test.ts"],
  },
});
