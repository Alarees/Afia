import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import path from 'path'

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: [
      { find: '@/shared', replacement: path.resolve(__dirname, '../shared/src') },
      { find: '@',        replacement: path.resolve(__dirname, './src') },
    ],
  },
  preview: { host: '0.0.0.0', allowedHosts: true },
  server: {
    port: 5173,
    proxy: {
      '/api': { target: 'http://localhost:5000', changeOrigin: true },
    },
  },
})
