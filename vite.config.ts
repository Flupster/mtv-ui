import { defineConfig } from "vitest/config";
import react, { reactCompilerPreset } from "@vitejs/plugin-react";
import babel from "@rolldown/plugin-babel";
import tailwindcss from "@tailwindcss/vite";
import { execSync } from "node:child_process";
import pkg from "./package.json" with { type: "json" };

/** Run a git command, or return "" outside a git checkout (e.g. a downloaded zip). */
const git = (args: string) => {
  try {
    return execSync(`git ${args}`, { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim();
  } catch {
    return "";
  }
};

export default defineConfig({
  plugins: [react(), babel({ presets: [reactCompilerPreset()] }), tailwindcss()],
  // Build info shown in the app (see src/config/version.ts), fixed when the build or dev server starts.
  define: {
    __APP_VERSION__: JSON.stringify(pkg.version),
    __GIT_COMMIT__: JSON.stringify(git("rev-parse --short HEAD")),
    __GIT_DIRTY__: JSON.stringify(git("status --porcelain") !== ""),
  },
  // "@/..." imports resolve to src/ (paths in tsconfig.json).
  resolve: { tsconfigPaths: true },
  // In dev (and `vite preview`) the page isn't served by minusten.tv, so send its relative /api
  // requests there, as nginx does in production. Note: these hit the live backend.
  server: { proxy: { "/api": { target: "https://minusten.tv", changeOrigin: true } } },
  preview: { proxy: { "/api": { target: "https://minusten.tv", changeOrigin: true } } },
  build: {
    // dash.js alone is ~1 MB; the single bundle is expected to be large.
    chunkSizeWarningLimit: 1500,
  },
  test: {
    environment: "happy-dom",
    setupFiles: ["./src/test/setup.ts"],
    // Fresh module state per test file: stores and the socket mock are module singletons.
    isolate: true,
  },
});
