import { defineConfig } from "vitest/config";
import react, { reactCompilerPreset } from "@vitejs/plugin-react";
import babel from "@rolldown/plugin-babel";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  plugins: [react(), babel({ presets: [reactCompilerPreset()] }), tailwindcss()],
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
