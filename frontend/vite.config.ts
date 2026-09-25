import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    host: true,
    // En desarrollo, la API corre con `uvicorn` en el puerto 8000
    proxy: { '/api': { target: 'http://127.0.0.1:8000', ws: true } },
  },
})
