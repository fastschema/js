import path from "node:path";

import terser from "@rollup/plugin-terser";
import typescript from "@rollup/plugin-typescript";
import { defineConfig } from "vite";

const isProduction = process.env.NODE_ENV === "production";
export default defineConfig(({ mode }) => {
  // `vite build --mode umd` adds the file for script tags to a finished build.
  const buildUMD = mode === "umd";

  return {
    clearScreen: false,
    resolve: {
      // Test files import via bare roots ("src", "tests/..."), historically
      // resolved through tsconfig baseUrl. Vite's resolver ignores baseUrl, so
      // map both roots explicitly (array form) for the test runner.
      alias: [
        { find: "@tests", replacement: path.join(__dirname, "tests") },
        { find: "@", replacement: path.join(__dirname, "src") },
        { find: /^src$/, replacement: path.join(__dirname, "src") },
        { find: /^src\//, replacement: path.join(__dirname, "src/") },
        { find: /^tests\//, replacement: path.join(__dirname, "tests/") },
      ],
    },
    server: {
      port: 8001,
    },
    build: {
      modulePreload: false,
      minify: true,
      outDir: "dist",
      emptyOutDir: !buildUMD,
      lib: buildUMD
        ? {
            // UMD build - only for main package
            entry: "src/index.ts",
            name: "fastschema",
            fileName: () => "index.umd.js",
            formats: ["umd"],
          }
        : {
            // ES/CJS build - for both main and react packages
            entry: {
              index: "src/index.ts",
              react: "src/react/index.ts",
            },
            name: "fastschema",
            formats: ["es", "cjs"],
            // CJS entry must use a real .cjs extension. package.json sets
            // "type": "module", so a .js file is parsed as ESM by Node and the
            // entry's internal require() of sibling chunks resolves against the
            // wrong base, breaking CommonJS consumers. ESM keeps .esm.js (still
            // ESM under type:module).
            fileName: (format, entryName) =>
              format === "cjs" ? `${entryName}.cjs` : `${entryName}.esm.js`,
          },
      rollupOptions: {
        external: (id) => {
          // Externalize peer dependencies
          return ["react", "react-dom", "zod"].includes(id);
        },
        plugins: [
          !buildUMD &&
            typescript({
              tsconfig: "tsconfig.json",
              declaration: true,
              declarationDir: "dist",
              outDir: "dist",
              rootDir: "src",
            }),
          isProduction &&
            terser({
              keep_classnames: true,
              keep_fnames: true,
              output: {
                comments: false,
              },
            }),
        ],
        output: {
          exports: "named",
          preserveModules: false,
          globals: {
            react: "React",
            "react-dom": "ReactDOM",
          },
        },
      },
    },
    test: {
      fileParallelism: false,
      coverage: {
        cleanOnRerun: true,
        enabled: true,
        provider: "v8",
        reporter: ["text", "json", ["html"]],
      },
    },
  };
});
