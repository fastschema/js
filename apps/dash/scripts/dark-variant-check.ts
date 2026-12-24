import type { Plugin } from "vite";

/** Whether the CSS holds at least one rule made from a `dark:` class. */
export const hasDarkVariants = (css: string): boolean => /\.dark\\:/.test(css);

/**
 * Fails a build whose CSS has no `dark:` rules. A malformed `@custom-variant`
 * makes the optimizer drop every one of them with only a warning, and the
 * colour tokens keep working, so nothing else shows that the styles are gone.
 */
export const darkVariantCheck = (): Plugin => ({
  name: "dash:dark-variant-check",
  apply: "build",
  generateBundle(_options, bundle) {
    const css = Object.values(bundle)
      .filter((file) => file.type === "asset" && file.fileName.endsWith(".css"))
      .map((file) => String((file as { source: string | Uint8Array }).source))
      .join("\n");

    if (!hasDarkVariants(css)) {
      this.error(
        "The built CSS has no `dark:` rules. Check `@custom-variant dark` in src/styles.css.",
      );
    }
  },
});
