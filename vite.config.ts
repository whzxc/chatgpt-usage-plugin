import { defineConfig, lazyPlugins } from "vite-plus";
import react from "@vitejs/plugin-react";
import { fileURLToPath } from "node:url";
import pkg from "./package.json" with { type: "json" };

const ignorePatterns = [
  "dist/**",
  "output/**",
  "design/**",
  "plugins/**",
  "docs/**",
  "adg.config.mjs",
  "**/*.{css,html,json,lock,md,svg}",
  ".github/workflows/plugin.yml",
];

export default defineConfig({
  root: fileURLToPath(new URL("./ui", import.meta.url)),
  plugins: lazyPlugins(() => [react()]),
  define: { __PLUGIN_VERSION__: JSON.stringify(pkg.version) },
  // Why: Strip MCP SDK AppBridge console.debug calls so Chromium does not retain polled payloads in memory.
  optimizeDeps: {
    rolldownOptions: { treeshake: { manualPureFunctions: ["console.debug"] } },
  },
  server: { host: "127.0.0.1", port: 5188, strictPort: true },
  fmt: { ignorePatterns, printWidth: 80 },
  lint: {
    ignorePatterns,
    options: { typeAware: true, typeCheck: true },
  },
});
