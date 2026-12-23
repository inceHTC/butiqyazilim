import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import { defineConfig } from 'vite';

export default defineConfig(({ isSsrBuild }) => {
  return {
    plugins: [react(), tailwindcss()],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    build: {
      rollupOptions: {
        // Ön render (SSR) derlemesinde chunk bölme gerekmez.
        output: isSsrBuild ? {} : {
          manualChunks: {
            'react-vendor': ['react', 'react-dom', 'react-router-dom'],
            // Firebase bilerek tek chunk'ta toplanmaz: herkese açık sayfalar yalnızca
            // firestore/lite yükler, auth/storage/tam firestore sadece /admin'de iner.
          },
        },
      },
    },
    server: {
      hmr: process.env.DISABLE_HMR !== 'true',
    },
  };
});
