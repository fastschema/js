/**
 * FastSchema UI Registry Generator
 *
 * Scans all fsui domains and generates a single shadcn-compatible registry.json.
 * Run `shadcn build` after this to create the final output with inline content.
 *
 * Usage:
 *   pnpm registry:generate           # Generate registry.json
 *   pnpm registry:generate --check   # Check without writing (CI mode)
 */

import { readFileSync, writeFileSync, existsSync, readdirSync, statSync } from "fs";
import { join, basename } from "path";

// ============================================================================
// Configuration
// ============================================================================

const REGISTRY_ROOT = "apps/dash/src/registry/fsui";
const OUTPUT_FILE = "apps/dash/registry.json";

// npm packages to exclude from dependencies (peer deps or workspace)
const EXCLUDED_PACKAGES = [
  "react", "react-dom", "react/jsx-runtime",
  "@types/react", "@types/react-dom",
  "fastschema" // workspace dependency
];

// Domain descriptions
const DESCRIPTIONS: Record<string, string> = {
  fscommon: "Common utilities, icons, and shared components",
  fseditor: "Rich text editor based on TipTap",
  fsfilter: "Query filter builder UI",
  fsform: "Form components and utilities",
  fslayout: "Layout components (sidebar, navigation)",
  fsmedia: "Media library and file management",
  fstable: "Table components with sorting and pagination",
  primitives: "Re-exported shadcn/ui primitives",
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

function extractImports(content: string): string[] {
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

  return imports;
}

function categorizeImports(imports: string[], currentDomain: string, allDomains: string[]): DependencyInfo {
  const deps: DependencyInfo = {
    npm: new Set(),
    shadcn: new Set(),
    fsui: new Set(),
  };

  for (const imp of imports) {
    // Skip relative imports
    if (imp.startsWith(".")) continue;

    // shadcn components (from @/components/ui/ or @/registry/fsui/primitives/)
    if (imp.startsWith("@/components/ui/")) {
      deps.shadcn.add(imp.replace("@/components/ui/", ""));
      continue;
    }
    if (imp.startsWith("@/registry/fsui/primitives/")) {
      deps.shadcn.add(imp.replace("@/registry/fsui/primitives/", ""));
      continue;
    }

    // fsui components (cross-domain)
    if (imp.startsWith("@/registry/fsui/")) {
      const domain = imp.replace("@/registry/fsui/", "").split("/")[0];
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
    const entries = readdirSync(dir);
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
      } else if (entry.match(/\.(ts|tsx)$/) && !entry.endsWith(".test.ts") && !entry.endsWith(".spec.ts")) {
        files.push(fullPath);

        const content = readFileSync(fullPath, "utf-8");
        const imports = extractImports(content);
        const fileDeps = categorizeImports(imports, domainName, allDomains);

        fileDeps.npm.forEach((d) => deps.npm.add(d));
        fileDeps.shadcn.forEach((d) => deps.shadcn.add(d));
        fileDeps.fsui.forEach((d) => deps.fsui.add(d));
      }
    }
  }

  scanDir(domainPath);
  return { files, deps };
}

// ============================================================================
// Registry Generation
// ============================================================================

function formatTitle(domainName: string): string {
  return domainName
    .replace(/^fs/, "FS ")
    .replace(/-/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

function getFileType(filePath: string): RegistryFile["type"] {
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

  const items: RegistryItem[] = [];

  for (const domain of domains) {
    const domainPath = join(REGISTRY_ROOT, domain);
    console.log(`Processing: ${domain}`);

    const { files, deps } = scanDomain(domainPath, domains);

    // Convert file paths to be relative to apps/dash/
    const registryFiles: RegistryFile[] = files.map((f) => ({
      path: f.replace(/^apps\/dash\//, ""),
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
    if (npmDeps.length) {
      item.dependencies = npmDeps;
    }
    if (registryDeps.length) {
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

  if (!checkOnly) {
    writeFileSync(OUTPUT_FILE, JSON.stringify(registry, null, 2) + "\n");
    console.log(`\nWritten: ${OUTPUT_FILE}`);
  } else {
    console.log(`\nWould write: ${OUTPUT_FILE}`);
  }

  console.log(`\nNext: Run 'cd apps/dash && npx shadcn@latest build' to generate final output`);
}

// ============================================================================
// Main
// ============================================================================

const checkOnly = process.argv.includes("--check");
generateRegistry(checkOnly);
