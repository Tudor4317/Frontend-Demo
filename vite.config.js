import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

const DEFAULT_BACKEND_URL = 'http://127.0.0.1:3000';

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => {
  // `loadEnv(..., '')` reads every variable (not only VITE_*), so the proxy
  // target can stay server-side and never be inlined into the client bundle.
  const env = loadEnv(mode, process.cwd(), '');
  const backendUrl = (
    env.VITE_API_PROXY_TARGET ||
    env.BACKEND_URL ||
    DEFAULT_BACKEND_URL
  ).replace(/\/+$/, '');

  // Both routers are proxied: `/api` is the canonical prefix, `/auth` keeps
  // the bare auth routes usable for older clients.
  const proxy = {
    '/api': {
      target: backendUrl,
      changeOrigin: true,
      secure: false,
    },
    '/auth': {
      target: backendUrl,
      changeOrigin: true,
      secure: false,
    },
  };

  return {
    plugins: [react()],
    server: {
      port: 5173,
      strictPort: false,
      proxy,
    },
    // `vite preview` serves the production bundle and needs the same proxy
    // when the API is not served from the same origin.
    preview: {
      port: 4173,
      strictPort: false,
      proxy,
    },
    // Build output
    build: {
      outDir: 'dist',
      sourcemap: true,
      rollupOptions: {
        output: {
          manualChunks: {
            vendor: ['react', 'react-dom'],
          },
        },
      },
    },
  };
});
