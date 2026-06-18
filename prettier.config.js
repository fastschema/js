//  @ts-check

// Re-export the shared Prettier config so the root `pnpm format` formats the
// whole monorepo with the same rules each package uses.
/** @type {import('prettier').Config} */
export { default } from "@fastschema/eslint-config/prettier.config.js";
