import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  // Its own port, so it does not swap places with other Vite projects on 5173.
  server: { port: 5180 },
  preview: { port: 5180 },
})
