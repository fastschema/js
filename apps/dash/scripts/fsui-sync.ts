import { watch } from "fs";
import { execSync } from "child_process";
import { join } from "path";

const REGISTRY_DIR = join(process.cwd(), "../../packages/fsui/public/r");
const DOMAINS = [
  "fscommon",
  "fseditor",
  "fsfilter",
  "fsform",
  "fslayout",
  "fsmedia",
  "fstable",
  "fspage-content-form",
  "fspage-content-list",
  "fspage-login",
  "fspage-roles",
  "fspage-schema-diagram",
  "fspage-schema-edit",
  "fspage-users",
];

const debounceMs = 1000;
let timeout: ReturnType<typeof setTimeout> | null = null;

function reinstall(domain: string) {
  console.log(`[dash] Reinstalling @fastschema/${domain}...`);
  try {
    execSync(`npx shadcn@latest add @fastschema/${domain} --overwrite`, {
      stdio: "inherit",
    });
    console.log(`[dash] ${domain} reinstalled`);
  } catch (err) {
    console.error(`[dash] Failed to reinstall ${domain}:`, err);
  }
}

console.log(`[dash] Watching ${REGISTRY_DIR} for changes...`);

watch(REGISTRY_DIR, (_event, filename) => {
  if (!filename?.endsWith(".json")) return;

  const domain = filename.replace(".json", "");
  if (!DOMAINS.includes(domain)) return;

  if (timeout) clearTimeout(timeout);
  timeout = setTimeout(() => {
    console.log(`[dash] Registry change: ${filename}`);
    reinstall(domain);
  }, debounceMs);
});
