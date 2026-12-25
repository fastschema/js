import { describe, expect, test } from "vitest";

import {
  categorizeImports,
  extractImports,
  formatTitle,
  getFileType,
  getTarget,
  withVersions,
} from "./generate-registry";

describe("extractImports", () => {
  test("collects module specifiers from import statements", () => {
    const code = `import { a } from "react";\nimport b from './local';`;
    expect(extractImports(code)).toEqual(["react", "./local"]);
  });

  test("collects specifiers from re-export statements", () => {
    const code = `export { x } from "@/components/ui/button";`;
    expect(extractImports(code)).toEqual(["@/components/ui/button"]);
  });

  test("collects specifiers of files that are loaded on demand", () => {
    const code = `lazy(() =>\n  import("react-color").then((m) => m));\nawait import(\n  '@/components/fsui/fseditor'\n);`;
    expect(extractImports(code)).toEqual([
      "react-color",
      "@/components/fsui/fseditor",
    ]);
  });

  test("returns an empty array when there are no imports", () => {
    expect(extractImports("const x = 1;")).toEqual([]);
  });
});

describe("categorizeImports", () => {
  const domains = ["fstable", "fscommon"];

  test("classifies shadcn ui imports", () => {
    const deps = categorizeImports(["@/components/ui/button"], "fstable", domains);
    expect([...deps.shadcn]).toEqual(["button"]);
  });

  test("classifies cross-domain fsui imports and skips the current domain", () => {
    const deps = categorizeImports(
      ["@/components/fsui/fscommon", "@/components/fsui/fstable"],
      "fstable",
      domains,
    );
    expect([...deps.fsui]).toEqual(["fscommon"]);
  });

  test("collects npm packages and scopes scoped names", () => {
    const deps = categorizeImports(
      ["lucide-react", "@tanstack/react-table"],
      "fstable",
      domains,
    );
    expect([...deps.npm].sort()).toEqual(["@tanstack/react-table", "lucide-react"]);
  });

  test("leaves out React and relative imports", () => {
    const deps = categorizeImports(
      ["react", "react-dom", "./local"],
      "fstable",
      domains,
    );
    expect([...deps.npm]).toEqual([]);
  });
});

describe("formatTitle", () => {
  test("expands the fs prefix and title-cases the remainder", () => {
    expect(formatTitle("fstable")).toBe("FS Table");
  });

  test("replaces hyphens with spaces", () => {
    expect(formatTitle("fspage-content-form")).toBe("FS Page Content Form");
  });
});

describe("getFileType", () => {
  test("types use- prefixed files as hooks", () => {
    expect(getFileType("src/fstable/use-fstable.ts")).toBe("registry:hook");
  });

  test("types files under a hooks/ directory as hooks", () => {
    expect(getFileType("src/fsmedia/hooks/use-file-operations.ts")).toBe(
      "registry:hook",
    );
  });

  test("types plain .ts files as libs", () => {
    expect(getFileType("src/fscommon/utils.ts")).toBe("registry:lib");
  });

  test("types .tsx files as ui", () => {
    expect(getFileType("src/fscommon/alert.tsx")).toBe("registry:ui");
  });
});

test("getTarget keeps the folders of the components", () => {
  expect(getTarget("src/fstable/hooks/use-a.ts")).toBe(
    "components/fsui/fstable/hooks/use-a.ts",
  );
});

test("withVersions adds the versions and the types of the packages", () => {
  const versions = {
    dagre: "^0.8.5",
    "@types/dagre": "^0.7.53",
    fastschema: "workspace:*",
  };
  expect(withVersions(["dagre", "fastschema", "other"], versions)).toEqual({
    dependencies: ["dagre@^0.8.5", "fastschema", "other"],
    devDependencies: ["@types/dagre@^0.7.53"],
  });
});
