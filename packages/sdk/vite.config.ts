import path from "node:path";

import terser from "@rollup/plugin-terser";
import typescript from "@rollup/plugin-typescript";
import { defineConfig } from "vite";

const isProduction = process.env.NODE_ENV === "production";
const buildUMD = process.env.BUILD_UMD === "true";

export default defineConfig({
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
    outDir: buildUMD ? "dist/umd-temp" : "dist",
    lib: buildUMD
      ? {
          // UMD build - only for main package
          entry: "src/index.ts",
          name: "fastschema",
          fileName: "index",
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
        entryFileNames: buildUMD
          ? undefined
          : (chunkInfo) => {
              return chunkInfo.name === "react"
                ? "react.[format].js"
                : "[name].[format].js";
            },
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
});
