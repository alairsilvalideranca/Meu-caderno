import { defineConfig } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';

const PORT = 5731;

export default defineConfig(({ mode }) => ({
  base: './',
  // O modo "single" empacota tudo em um unico HTML, para baixar e abrir sem servidor.
  plugins: mode === 'single' ? [viteSingleFile()] : [],
  build: {
    outDir: mode === 'single' ? 'dist-single' : 'dist',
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
