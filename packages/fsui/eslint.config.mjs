import baseConfig from "@fastschema/eslint-config/eslint.config.mjs";

/**
 * fsUI is a shadcn component registry, not a normal app package. Its source
 * imports through "@/" aliases (e.g. "@/components/ui/button") that only
 * resolve inside the consumer app, and it ships components verbatim to that
 * app. Two consequences shape the lint setup below:
 *
 *  - The "@/" aliases are intentionally unresolvable here, so type-aware and
 *    import-resolution rules fire on every registry import. Auto-fixing them
 *    (adding file extensions, reordering alias imports) would rewrite the
 *    shipped source away from shadcn convention and diverge it from the dash
 *    copy that re-syncs from this package. We therefore disable exactly those
 *    environment-driven rules for src/** rather than mutate registry output.
 *  - minimal-tiptap is vendored third-party editor code; the shared config
 *    already excludes its dash-app copy, so we mirror that for the package path.
 *
 * @type {import("eslint").Linter.Config}
 */
export default [
  ...baseConfig,
  {
    // Vendored TipTap editor — not authored here, excluded like its dash copy.
    // The flat-config file itself is tooling, not lintable source.
    ignores: [
      "src/fseditor/minimal-tiptap/**",
      "eslint.config.mjs",
      "vitest.config.ts",
    ],
  },
  {
    // Registry source: "@/" aliases resolve only in the consumer, so import
    // resolution and alias-induced type errors are environment artifacts.
    files: ["src/**/*.{ts,tsx}"],
    rules: {
      "import/extensions": "off",
      "import/order": "off",
      "@typescript-eslint/no-redundant-type-constituents": "off",
    },
  },
  {
    // Build tooling: a CLI generator legitimately prints progress to stdout.
    files: ["scripts/**/*.ts"],
    rules: {
      "no-console": "off",
    },
  },
];
