import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  // En desarrollo, lo que empieza con /api va a la API local (npm run dev:api), igual que en Vercel
  server: { proxy: { '/api': 'http://localhost:3000' } },
})
