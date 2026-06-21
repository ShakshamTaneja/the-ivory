import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

const port = parseInt(process.env.IVORY_PORT || '5173');

export default defineConfig({
  plugins: [react()],
  base: './',
  build: { outDir: 'dist', emptyOutDir: true },
  server: {
    port,
    strictPort: !!process.env.IVORY_PORT,
    proxy: {
      // Ollama LLM API
      '/ollama': {
        target: 'http://127.0.0.1:11434',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/ollama/, ''),
      },
      // THE IVORY Data API — same files whether in Chrome or Electron
      '/api': {
        target: 'http://127.0.0.1:11435',
        changeOrigin: true,
      },
    },
  },
});
