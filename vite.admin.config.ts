import { renameSync } from 'fs'
import path from 'path'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import shop, { htmlEntry } from './vite.config.ts'

export default defineConfig({
  ...shop,
  plugins: [
    react(),
    tailwindcss(),
    htmlEntry('/admin.html'),
    {
      name: 'admin-index',
      writeBundle({ dir }) {
        renameSync(path.join(dir!, 'admin.html'), path.join(dir!, 'index.html'))
      },
    },
  ],
  build: { outDir: 'dist-admin', rollupOptions: { input: 'admin.html' } },
  server: { ...shop.server, port: 5174, strictPort: true },
  preview: { port: 4174, strictPort: true },
})
