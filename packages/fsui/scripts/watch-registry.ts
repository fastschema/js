import { execSync } from "node:child_process";
import { watch } from "node:fs";
import { join } from "node:path";

const SRC_DIR = join(process.cwd(), "src");
const debounceMs = 500;

let timeout: ReturnType<typeof setTimeout> | null = null;

function rebuild() {
  console.log("[fsui] Rebuilding registry...");
  try {
    execSync("pnpm build", { stdio: "inherit" });
    console.log("[fsui] Registry rebuilt successfully");
  } catch (error) {
    console.error("[fsui] Build failed:", error);
  }
}

console.log(`[fsui] Watching ${SRC_DIR} for changes...`);

watch(SRC_DIR, { recursive: true }, (event, filename) => {
  if (!filename?.match(/\.(ts|tsx)$/)) return;

  if (timeout) clearTimeout(timeout);
  timeout = setTimeout(() => {
    console.log(`[fsui] Change detected: ${filename}`);
    rebuild();
  }, debounceMs);
});

// Initial build
rebuild();
