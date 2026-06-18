// CLI sync script: console output is the intended user feedback channel.
/* eslint-disable no-console */
import { execSync } from "node:child_process";
import { watch } from "node:fs";
import { join } from "node:path";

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
  } catch (error) {
    console.error(`[dash] Failed to reinstall ${domain}:`, error);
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

/* eslint-enable no-console */
