import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    host: '0.0.0.0',
    port: 5175,
  },
  build: {
    outDir: 'dist',
    sourcemap: false,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (!id.includes('node_modules')) return;
          if (id.includes('/node_modules/react/') || id.includes('\\node_modules\\react\\') || id.includes('/node_modules/react-dom/') || id.includes('\\node_modules\\react-dom\\')) {
            return 'react-vendor';
          }
          if (id.includes('tesseract')) {
            return 'ocr-vendor';
          }
          if (id.includes('jspdf') || id.includes('html2canvas')) {
            return 'pdf-vendor';
          }
          if (id.includes('leaflet')) {
            return 'map-vendor';
          }
          if (id.includes('lucide-react') || id.includes('axios')) {
            return 'ui-vendor';
          }
        },
      },
    },
  },
});
