import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Env-gated sub-path support. Defaults keep standalone behaviour identical:
//   VITE_BASE             '/'      -> assets/HMR served at root (today's behaviour)
//   VITE_HMR_CLIENT_PORT  (unset)  -> HMR connects directly to :5173
// Behind the suite gateway the orchestrator sets VITE_BASE=/search/ and
// VITE_HMR_CLIENT_PORT=8080 so assets + the HMR socket resolve under /search/.
const base = process.env.VITE_BASE || '/';
const hmrClientPort = process.env.VITE_HMR_CLIENT_PORT
  ? Number(process.env.VITE_HMR_CLIENT_PORT)
  : undefined;

export default defineConfig({
  base,
  plugins: [react()],
  // Pin PostCSS to an empty config so Vite doesn't walk up the tree and pick
  // up an unrelated ~/postcss.config.js (which expects tailwindcss).
  css: { postcss: {} },
  server: {
    port: 5173,
    ...(hmrClientPort ? { hmr: { clientPort: hmrClientPort } } : {}),
    proxy: {
      '/api': {
        target: 'http://localhost:3001',
        changeOrigin: true
      }
    }
  }
});
