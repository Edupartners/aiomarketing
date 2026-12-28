import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { viteSingleFile } from "vite-plugin-singlefile";

// Web běží na GitHub Pages bez sestavení, proto se hotová aplikace ukládá do /app.
export default defineConfig(({ mode }) => ({
  base: "./",
  plugins: [react(), ...(mode === "ukazka" ? [viteSingleFile()] : [])],
  build: mode === "ukazka"
    ? { outDir: "ukazka", emptyOutDir: true, assetsInlineLimit: 1e8 }
    : { outDir: "../app", emptyOutDir: true },
}));
