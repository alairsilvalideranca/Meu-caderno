import { defineConfig } from "vite";
import { viteSingleFile } from "vite-plugin-singlefile";

const PORT = 5731;

export default defineConfig(({ mode }) => ({
  base: "./",
  // O modo "single" empacota tudo em um unico HTML, para baixar e abrir sem servidor.
  plugins: mode === "single" ? [viteSingleFile()] : [],
  // Aquele arquivo e offline por definicao, entao a sincronizacao sai dele e o
  // SDK do Supabase inteiro some junto, por tree-shaking.
  define: { SINCRONIZA: JSON.stringify(mode !== "single") },
  build: {
    outDir: mode === "single" ? "dist-single" : "dist",
    emptyOutDir: true,
  },
  server: {
    host: true,
    port: PORT,
    strictPort: true,
  },
  preview: {
    host: true,
    port: PORT + 1,
    strictPort: true,
  },
}));
