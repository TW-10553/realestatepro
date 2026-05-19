import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import path from 'path'

// Vite proxies /api → http://localhost:4000 so the browser only ever
// talks to port 5173. This sidesteps the corporate HTTP proxy that
// otherwise hijacks direct localhost:4000 calls from the browser.
export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  server: {
    proxy: {
      '/api': {
        target: 'http://127.0.0.1:4000',
        changeOrigin: true,
      },
    },
  },
})
