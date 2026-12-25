import { fileURLToPath, URL } from 'node:url';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { lanSyncPlugin } from './server/lanSyncPlugin.ts';

export default defineConfig({
  base: process.env.VITE_BASE || process.env.VITE_BASE_PATH || '/',
  plugins: [react(), tailwindcss(), lanSyncPlugin()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  build: {
    target: 'es2022',
    sourcemap: false,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('node_modules')) {
            if (id.includes('katex')) return 'katex';
            if (id.includes('lucide-react')) return 'icons';
            if (id.includes('dexie') || id.includes('ts-fsrs')) return 'storage';
            if (id.includes('react') || id.includes('zustand')) return 'vendor';
          }
          return undefined;
        },
      },
    },
  },
  server: {
    port: 5174,
    strictPort: false,
  },
  preview: {
    host: '0.0.0.0',
    port: 4174,
  },
});
