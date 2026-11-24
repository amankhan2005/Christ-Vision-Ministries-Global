import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath } from 'node:url';

const r = (p) => fileURLToPath(new URL(p, import.meta.url));
// Local API (macOS reserves :5000 for AirPlay, so the API defaults to :5050).
const API = process.env.VITE_DEV_API || 'http://localhost:5050';

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      // Admin role → permission map shared with the API (website content lives in src/content/).
      '@cvm/roles': r('../server/config/roles.js'),
    },
  },
  server: {
    port: 5173,
    fs: { allow: ['..'] },
    proxy: { '/api': API },
  },
  preview: { port: 4173, proxy: { '/api': API } },
  build: {
    target: 'es2020',
    sourcemap: false,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('node_modules/react') || id.includes('node_modules/scheduler')) return 'react';
          if (id.includes('node_modules/react-router')) return 'router';
          return undefined;
        },
      },
    },
  },
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./tests/setup.js'],
    include: ['tests/**/*.test.{js,jsx}'],
    css: false,
  },
});
