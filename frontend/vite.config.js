import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { resolve } from 'path'
import net from 'node:net'

const rootDir = import.meta.dirname

function isLocalPortOpen(port, host = '127.0.0.1', timeoutMs = 150) {
  return new Promise((resolveProbe) => {
    const socket = net.createConnection({ port, host })
    let settled = false
    const finish = (open) => {
      if (settled) return
      settled = true
      socket.destroy()
      resolveProbe(open)
    }
    socket.setTimeout(timeoutMs)
    socket.once('connect', () => finish(true))
    socket.once('timeout', () => finish(false))
    socket.once('error', () => finish(false))
  })
}

async function resolveProxyTarget(envTarget, primaryPort, fallbackPort) {
  if (envTarget) return envTarget
  if (await isLocalPortOpen(primaryPort)) return `http://127.0.0.1:${primaryPort}`
  if (await isLocalPortOpen(fallbackPort)) return `http://127.0.0.1:${fallbackPort}`
  // Default to native backend ports (3002 / 8001) on Windows unless Docker ports (3001 / 8000) are active
  return `http://127.0.0.1:${fallbackPort}`
}

export default defineConfig(async ({ command }) => {
  const apiTarget =
    command === 'serve'
      ? await resolveProxyTarget(process.env.VITE_API_PROXY_TARGET, 3001, 3002)
      : 'http://127.0.0.1:3002'
  const aiTarget =
    command === 'serve'
      ? await resolveProxyTarget(process.env.VITE_AI_PROXY_TARGET, 8000, 8001)
      : 'http://127.0.0.1:8001'

  return {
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
          target: aiTarget,
          changeOrigin: true,
        },
        '/api/v1/gis/buffer-analysis': {
          target: aiTarget,
          changeOrigin: true,
        },
        '/api/v1/gis/risk-zoning': {
          target: aiTarget,
          changeOrigin: true,
        },
        '/api/v1/analytics': {
          target: aiTarget,
          changeOrigin: true,
        },
        '/api': {
          target: apiTarget,
          changeOrigin: true,
        },
        '/uploads': {
          target: apiTarget,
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
          if (id.includes('zrender')) {
            return 'zrender-vendor';
          }
          if (id.includes('echarts')) {
            return 'echarts-vendor';
          }
          if (id.includes('chart.js')) {
            return 'chartjs-vendor';
          }
          if (id.includes('leaflet')) {
            return 'map-vendor';
          }
          if (id.includes('jszip')) {
            return 'zip-vendor';
          }
          if (id.includes('xlsx')) {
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
  }
})
