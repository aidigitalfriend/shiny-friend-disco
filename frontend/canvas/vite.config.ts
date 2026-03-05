import path from 'path';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  server: {
    port: 3101,
    host: '0.0.0.0',
    allowedHosts: ['build.onelastai.co', 'canvas.onelastai.co'],
    proxy: {
      '/api': {
        target: 'http://localhost:3202',
        changeOrigin: true,
      },
    }
  },
  preview: {
    port: 3101,
    host: '0.0.0.0',
    allowedHosts: ['build.onelastai.co', 'canvas.onelastai.co'],
  },
  plugins: [react()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, '.'),
      '@shared': path.resolve(__dirname, './shared'),
    }
  }
});
