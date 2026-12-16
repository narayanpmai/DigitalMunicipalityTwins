import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { resolve } from 'path'

const rootDir = import.meta.dirname

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@': resolve(rootDir, './src')
    }
  },
  root: '.',
  server: {
    host: '0.0.0.0',
    port: 5174,
    strictPort: true,
    proxy: {
      '/api/v1/chat': {
        target: 'http://localhost:8000',
        changeOrigin: true,
      },
      '/api/v1/gis/buffer-analysis': {
        target: 'http://localhost:8000',
        changeOrigin: true,
      },
      '/api/v1/gis/risk-zoning': {
        target: 'http://localhost:8000',
        changeOrigin: true,
      },
      '/api/v1/analytics': {
        target: 'http://localhost:8000',
        changeOrigin: true,
      },
      '/api': {
        target: 'http://localhost:3001',
        changeOrigin: true,
      },
      '/uploads': {
        target: 'http://localhost:3001',
        changeOrigin: true,
      }
    }
  },
  build: {
    rollupOptions: {
      input: {
        'index': resolve(rootDir, 'index.html'),
        'app': resolve(rootDir, 'app.html'),
        'badapatra': resolve(rootDir, 'badapatra.html'),
        'one-pager': resolve(rootDir, 'one-pager.html'),
        'public-report': resolve(rootDir, 'public-report.html'),
        'super-admin': resolve(rootDir, 'super-admin.html'),
      },
      output: {
        manualChunks(id) {
          if (!id.includes('node_modules')) return;
          if (id.includes('/node_modules/react/') || id.includes('\\node_modules\\react\\') || id.includes('/node_modules/react-dom/') || id.includes('\\node_modules\\react-dom\\') || id.includes('react-router')) {
            return 'react-vendor';
          }
          if (id.includes('echarts') || id.includes('zrender')) {
            return 'echarts-vendor';
          }
          if (id.includes('chart.js')) {
            return 'chartjs-vendor';
          }
          if (id.includes('leaflet')) {
            return 'map-vendor';
          }
          if (id.includes('xlsx') || id.includes('jszip')) {
            return 'xlsx-vendor';
          }
          if (id.includes('lucide-react') || id.includes('@tanstack') || id.includes('axios')) {
            return 'ui-vendor';
          }
        },
      },
    }
  },
  define: {
    'import.meta.env.VITE_API_URL': JSON.stringify(process.env.VITE_API_URL || '/api/v1')
  }
})
