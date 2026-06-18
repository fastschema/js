import { readFileSync } from "node:fs";

// fsui is a shadcn REGISTRY, not a normal package: its components are referenced
// as file-path strings inside registry.json, never imported as TS modules. A
// normal knip config would flag every registry component as "unused" (a
// catastrophic false-positive). So for fsui we run with no entry points and
// ignore every path the registry ships — knip is therefore NOT the safety net
// for fsui dead-code (that removal is done manually from the audit). dash and
// sdk are ordinary import graphs where knip IS reliable.
type RegistryItem = { files?: { path: string }[] };
type Registry = { items?: RegistryItem[] };

const registry: Registry = JSON.parse(
  readFileSync("packages/fsui/registry.json", "utf8"),
);
const fsuiRegistryPaths = (registry.items ?? []).flatMap((item) =>
  (item.files ?? []).map((file) => file.path),
);

const config = {
  workspaces: {
    "apps/dash": {
      entry: ["src/main.tsx", "src/routes/**/*.{ts,tsx}"],
      project: ["src/**/*.{ts,tsx}"],
      // components/fsui is a verbatim mirror of the fsui registry (referenced as
      // registry file-paths, not a dash import graph) — same false-positive
      // risk as the fsui package, so it is not judged by knip here.
      ignore: ["src/components/fsui/**"],
    },
    "packages/sdk": {
      entry: ["src/index.ts", "src/react/index.ts"],
      project: ["src/**/*.{ts,tsx}"],
    },
    "packages/fsui": {
      // Registry model: no import-graph entry points. Ignore every shipped
      // registry path so components are not mis-flagged as dead.
      entry: [],
      project: ["src/**/*.{ts,tsx}"],
      ignore: fsuiRegistryPaths,
    },
  },
};

export default config;
