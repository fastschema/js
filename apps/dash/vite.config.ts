import { resolve } from "node:path";

import tailwindcss from "@tailwindcss/vite";
// import { tanstackRouter } from "@tanstack/router-plugin/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";
import { analyzer } from "vite-bundle-analyzer";

import { darkVariantCheck } from "./scripts/dark-variant-check";

// https://vitejs.dev/config/
export default defineConfig({
  // Dashboard is embedded under /dash by the core server; the router basepath
  // (apps/dash/src/main.tsx) is "/dash", so asset URLs must share that prefix.
  base: "/dash/",
  clearScreen: false,
  plugins: [
    react({
      // babel: {
      //   plugins: [["babel-plugin-react-compiler"]],
      // },
    }),
    // tanstackRouter({
    //   autoCodeSplitting: true,
    // }),
    tailwindcss(),
    darkVariantCheck(),
    // Bundle analyzer opens a server on every build; gate it so normal/CI
    // builds stay non-interactive. Enable with ANALYZE=1.
    ...(process.env.ANALYZE
      ? [
          analyzer({
            openAnalyzer: true,
            analyzerMode: "server",
          }),
        ]
      : []),
  ],
  resolve: {
    alias: [
      { find: "@", replacement: resolve(__dirname, "./src") },
      // The colour picker asks for both packages. They hold the same functions.
      { find: /^lodash-es\/(.*)$/, replacement: "lodash/$1" },
    ],
  },
  server: {
    proxy: {
      "/api": {
        // Several checkouts can run side by side, each with its own server.
        target: process.env.DASH_API_TARGET ?? "http://localhost:8000",
        changeOrigin: true,
        ws: true,
      },
    },
  },
});
