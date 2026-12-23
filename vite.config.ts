import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  // subfolder GitHub Pages diatur saat build: BASE_PATH=/cek-aksesibilitas/ npm run build
  base: process.env.BASE_PATH ?? '/',
  server: { proxy: { '/api': `http://localhost:${process.env.API_PORT ?? 8787}` } },
  preview: { proxy: { '/api': `http://localhost:${process.env.API_PORT ?? 8787}` } },
})
