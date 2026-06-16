import { resolve } from "node:path";

import tailwindcss from "@tailwindcss/vite";
// import { tanstackRouter } from "@tanstack/router-plugin/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";
import { analyzer } from "vite-bundle-analyzer";

// https://vitejs.dev/config/
export default defineConfig({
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
    analyzer({
      openAnalyzer: true,
      analyzerMode: "server",
    }),
  ],
  // test: {
  //   globals: true,
  //   environment: 'jsdom',
  // },
  resolve: {
    alias: {
      "@": resolve(__dirname, "./src"),
    },
  },
  server: {
    proxy: {
      "/api": {
        target: "http://localhost:8000",
        changeOrigin: true,
        ws: true,
      },
    },
  },
});
