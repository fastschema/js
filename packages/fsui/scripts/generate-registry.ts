/**
 * FastSchema UI Registry Generator (packages/fsui)
 *
 * Scans all fsui domains and generates a shadcn-compatible registry.json.
 * Run `shadcn build` after this to create final output with inline content.
 *
 * Usage:
 *   pnpm build           # Generate registry.json + shadcn build
 *   pnpm build --check   # Check without writing (CI mode)
 */

import { readFileSync, writeFileSync, readdirSync, statSync } from "node:fs";
// The paths in the registry have "/" on every system.
import { join, basename } from "node:path/posix";

// ============================================================================
// Configuration
// ============================================================================

const REGISTRY_ROOT = "src";
const OUTPUT_FILE = "registry.json";

// npm packages that a project with shadcn already has
const EXCLUDED_PACKAGES = [
  "react", "react-dom", "react/jsx-runtime",
  "@types/react", "@types/react-dom",
];

// The dashboard uses the components with these versions.
const DASH_PACKAGE = "../../apps/dash/package.json";

// Domain descriptions
const DESCRIPTIONS: Record<string, string> = {
  fscommon: "Common utilities, icons, and shared components",
  fseditor: "Rich text editor based on TipTap",
  fsfilter: "Query filter builder UI",
  fsform: "Form components and utilities",
  fslayout: "Layout components (sidebar, navigation)",
  fsmedia: "Media library and file management",
  fstable: "Table components with sorting and pagination",
  "fspage-content-form": "Content form with field renderers",
  "fspage-content-list": "Content list with table view",
  "fspage-login": "Login page components",
  "fspage-roles": "Role and permission management",
  "fspage-schema-diagram": "ER diagram visualization",
  "fspage-schema-edit": "Schema editor components",
  "fspage-users": "User management components",
};

// ============================================================================
// Types
// ============================================================================

interface RegistryFile {
  path: string;
  /** Where the file is saved in the project of the user. */
  target: string;
  type: "registry:ui" | "registry:hook" | "registry:lib";
}

interface RegistryItem {
  name: string;
  type: "registry:ui";
  title: string;
  description: string;
  dependencies?: string[];
  devDependencies?: string[];
  registryDependencies?: string[];
  files: RegistryFile[];
}

interface Registry {
  $schema: string;
  name: string;
  homepage: string;
  items: RegistryItem[];
}

interface DependencyInfo {
  npm: Set<string>;
  shadcn: Set<string>;
  fsui: Set<string>;
}

// ============================================================================
// Dependency Extraction
// ============================================================================

export function extractImports(content: string): string[] {
  const imports: string[] = [];

  // Match: import ... from "..."
  const importRegex = /import\s+(?:[\w\s{},*]+\s+from\s+)?["']([^"']+)["']/g;
  let match;
  while ((match = importRegex.exec(content)) !== null) {
    imports.push(match[1]);
  }

  // Match: export ... from "..."
  const exportRegex = /export\s+(?:[\w\s{},*]+\s+from\s+)?["']([^"']+)["']/g;
  while ((match = exportRegex.exec(content)) !== null) {
    imports.push(match[1]);
  }

  // Match: import("...")
  const dynamicImportRegex = /import\(\s*["']([^"']+)["']\s*\)/g;
  while ((match = dynamicImportRegex.exec(content)) !== null) {
    imports.push(match[1]);
  }

  return imports;
}

export function categorizeImports(imports: string[], currentDomain: string, allDomains: string[]): DependencyInfo {
  const deps: DependencyInfo = {
    npm: new Set(),
    shadcn: new Set(),
    fsui: new Set(),
  };

  for (const imp of imports) {
    // Skip relative imports
    if (imp.startsWith(".")) continue;

    // shadcn components (from @/components/ui/)
    if (imp.startsWith("@/components/ui/")) {
      deps.shadcn.add(imp.replace("@/components/ui/", ""));
      continue;
    }

    // fsui components (cross-domain) - handle both old and new paths
    if (imp.startsWith("@/registry/fsui/") || imp.startsWith("@/components/fsui/")) {
      const prefix = imp.startsWith("@/registry/fsui/") ? "@/registry/fsui/" : "@/components/fsui/";
      const domain = imp.replace(prefix, "").split("/")[0];
      if (domain !== currentDomain && !domain.startsWith("_") && allDomains.includes(domain)) {
        deps.fsui.add(domain);
      }
      continue;
    }

    // Skip other internal aliases
    if (imp.startsWith("@/")) continue;

    // npm packages
    const pkg = imp.startsWith("@")
      ? imp.split("/").slice(0, 2).join("/")
      : imp.split("/")[0];

    if (!EXCLUDED_PACKAGES.includes(pkg)) {
      deps.npm.add(pkg);
    }
  }

  return deps;
}

function scanDomain(domainPath: string, allDomains: string[]): {
  files: string[];
  deps: DependencyInfo;
} {
  const domainName = basename(domainPath);
  const files: string[] = [];
  const deps: DependencyInfo = {
    npm: new Set(),
    shadcn: new Set(),
    fsui: new Set(),
  };

  function scanDir(dir: string) {
    const entries = readdirSync(dir).sort(); // The order depends on the system.
    for (const entry of entries) {
      const fullPath = join(dir, entry);
      const stat = statSync(fullPath);

      // Skip legacy directories and registry.json
      if (entry.startsWith("_legacy") || entry === "registry.json") continue;

      if (stat.isDirectory()) {
        // Allow _components but not _legacy*
        if (!entry.startsWith("_") || entry === "_components") {
          scanDir(fullPath);
        }
      } else if (/\.(ts|tsx)$/.test(entry) && !entry.endsWith(".test.ts") && !entry.endsWith(".spec.ts")) {
        files.push(fullPath);

        const content = readFileSync(fullPath, "utf-8");
        const imports = extractImports(content);
        const fileDeps = categorizeImports(imports, domainName, allDomains);

        for (const d of fileDeps.npm) deps.npm.add(d);
        for (const d of fileDeps.shadcn) deps.shadcn.add(d);
        for (const d of fileDeps.fsui) deps.fsui.add(d);
      }
    }
  }

  scanDir(domainPath);
  return { files, deps };
}

// ============================================================================
// Registry Generation
// ============================================================================

export function formatTitle(domainName: string): string {
  return domainName
    .replace(/^fs/, "FS ")
    .replace(/-/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

/**
 * Adds the versions of the dashboard to the packages, so that a new major
 * version does not break the components, and finds their packages with types.
 */
export function withVersions(
  packages: string[],
  versions: Record<string, string>,
): { dependencies: string[]; devDependencies: string[] } {
  const withVersion = (name: string) => {
    const version = versions[name];
    return !version || version.startsWith("workspace:")
      ? name
      : `${name}@${version}`;
  };
  return {
    dependencies: packages.map(withVersion),
    devDependencies: packages
      .map((name) => `@types/${name}`)
      .filter((name) => versions[name])
      .map(withVersion),
  };
}

/** The components import each other from "@/components/fsui". */
export function getTarget(filePath: string): string {
  return filePath.replace(/^src\//, "components/fsui/");
}

export function getFileType(filePath: string): RegistryFile["type"] {
  if (filePath.includes("/hooks/") || basename(filePath).startsWith("use-")) {
    return "registry:hook";
  }
  if (filePath.endsWith(".ts") && !filePath.endsWith(".tsx")) {
    return "registry:lib";
  }
  return "registry:ui";
}

function generateRegistry(checkOnly: boolean): void {
  console.log("FastSchema UI Registry Generator");
  console.log("================================\n");

  if (checkOnly) {
    console.log("CHECK MODE - No files will be written\n");
  }

  // Find all domains
  const domains = readdirSync(REGISTRY_ROOT)
    .filter((d) => {
      const fullPath = join(REGISTRY_ROOT, d);
      return statSync(fullPath).isDirectory() && !d.startsWith("_");
    })
    .sort();

  console.log(`Found ${domains.length} domains\n`);

  const dash = JSON.parse(readFileSync(DASH_PACKAGE, "utf-8"));
  const versions = { ...dash.devDependencies, ...dash.dependencies };
  const items: RegistryItem[] = [];

  for (const domain of domains) {
    const domainPath = join(REGISTRY_ROOT, domain);
    console.log(`Processing: ${domain}`);

    const { files, deps } = scanDomain(domainPath, domains);

    // File paths relative to src/
    const registryFiles: RegistryFile[] = files.map((f) => ({
      path: f,
      target: getTarget(f),
      type: getFileType(f),
    }));

    // Build registryDependencies
    const registryDeps = [
      ...Array.from(deps.shadcn),
      ...Array.from(deps.fsui).map((d) => `@fastschema/${d}`),
    ].sort();

    const item: RegistryItem = {
      name: domain,
      type: "registry:ui",
      title: formatTitle(domain),
      description: DESCRIPTIONS[domain] || `FastSchema ${formatTitle(domain)} components`,
      files: registryFiles,
    };

    // Only add non-empty arrays
    const npmDeps = Array.from(deps.npm).sort();
    const { dependencies, devDependencies } = withVersions(npmDeps, versions);
    if (dependencies.length > 0) {
      item.dependencies = dependencies;
    }
    if (devDependencies.length > 0) {
      item.devDependencies = devDependencies;
    }
    if (registryDeps.length > 0) {
      item.registryDependencies = registryDeps;
    }

    items.push(item);
    console.log(`  - ${files.length} files, ${npmDeps.length} npm deps, ${registryDeps.length} registry deps`);
  }

  // Create main registry.json
  const registry: Registry = {
    $schema: "https://ui.shadcn.com/schema/registry.json",
    name: "fastschema",
    homepage: "https://fastschema.com",
    items,
  };

  if (checkOnly) {
    console.log(`\nWould write: ${OUTPUT_FILE}`);
  } else {
    writeFileSync(OUTPUT_FILE, JSON.stringify(registry, null, 2) + "\n");
    console.log(`\nWritten: ${OUTPUT_FILE}`);
  }

  console.log(`\nNext: Run 'shadcn build' to generate final output`);
}

// ============================================================================
// Main
// ============================================================================

// Only run the generator when executed directly as a CLI, so the pure helpers
// above can be imported by tests without triggering a registry write.
const isDirectRun =
  typeof process !== "undefined" &&
  Boolean(process.argv[1]) &&
  /generate-registry\.ts$/.test(process.argv[1]);

if (isDirectRun) {
  const checkOnly = process.argv.includes("--check");
  generateRegistry(checkOnly);
}
