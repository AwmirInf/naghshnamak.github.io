import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  // در حالت پروداکشن پنل زیر /admin از همان سرور Node سرو می‌شود (Dockerfile مقدار VITE_BASE=/admin/ می‌گذارد)
  base: process.env.VITE_BASE || '/',
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      '/api': 'http://localhost:3000',
      '/uploads': 'http://localhost:3000',
      '/site-images': {
        target: 'http://localhost:3000',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/site-images/, ''),
      },
    },
  },
});
