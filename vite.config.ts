import { defineConfig } from "vite";
import react, { reactCompilerPreset } from "@vitejs/plugin-react";
import babel from "@rolldown/plugin-babel";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  plugins: [react(), babel({ presets: [reactCompilerPreset()] }), tailwindcss()],
  // "@/..." imports resolve to src/ (paths in tsconfig.json).
  resolve: { tsconfigPaths: true },
  build: {
    // dash.js alone is ~1 MB; the single bundle is expected to be large.
    chunkSizeWarningLimit: 1500,
  },
});
