import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// In development the React app (5173) talks to the Express API (4000) through this proxy.
const apiTarget = process.env.API_TARGET || 'http://127.0.0.1:4000'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    proxy: {
      '/api': apiTarget,
      '/uploads': apiTarget,
    },
  },
  // `npm run preview` serves the production build and must forward API calls too.
  preview: {
    proxy: {
      '/api': apiTarget,
      '/uploads': apiTarget,
    },
  },
})
