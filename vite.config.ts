import path from 'path'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig, type Plugin } from 'vite'

export const htmlEntry = (file: string): Plugin => ({
  name: 'html-entry',
  configureServer(server) {
    server.middlewares.use((req, _res, next) => {
      const url = req.url?.split('?')[0] ?? ''
      const page = !/\.\w+$/.test(url) || url.endsWith('.html')
      if (req.headers.accept?.includes('text/html') && page && !url.startsWith('/api')) req.url = file
      next()
    })
  },
})

export default defineConfig({
  plugins: [react(), tailwindcss(), htmlEntry('/index.html')],
  resolve: {
    alias: {
      '@': path.resolve(import.meta.dirname, './src'),
    },
  },
  server: {
    proxy: { '/api': { target: process.env.API_TARGET ?? 'http://127.0.0.1:3001' } },
  },
})
