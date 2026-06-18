import config from "@fastschema/eslint-config/eslint.config.mjs";

/** @type {import("eslint").Linter.Config[]} */
const dashConfig = [
  ...config,
  {
    // `components/fsui/**` is mirrored verbatim from the @fastschema/fsui
    // registry and is linted canonically in that package; `e2e/**` is a
    // standalone Playwright suite gated by its own run, not app-source lint.
    ignores: ["src/components/fsui/**", "e2e/**"],
  },
];

export default dashConfig;
