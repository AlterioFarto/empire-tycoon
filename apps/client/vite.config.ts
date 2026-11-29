import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const proxyTarget = env.VITE_PROXY_TARGET?.trim() || 'http://localhost:4000';

  const proxy = {
    '/api': { target: proxyTarget, changeOrigin: true },
    '/socket.io': { target: proxyTarget, ws: true, changeOrigin: true },
  };

  return {
    plugins: [react()],
    server: {
      port: 3000,
      strictPort: true,
      proxy,
    },
    preview: {
      port: 3000,
      strictPort: true,
      proxy,
    },
    build: {
      rollupOptions: {
        output: {
          manualChunks: {
            'react-vendor': ['react', 'react-dom', 'react-router-dom'],
            'motion-vendor': ['framer-motion'],
            'socket-vendor': ['socket.io-client'],
          },
        },
      },
    },
  };
});
