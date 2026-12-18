import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
export default defineConfig({
  base: './',
  plugins: [react()],
  server: {
    proxy: {
      '/api-crm': {
        target: process.env.VITE_CRM_TARGET ?? 'https://tu-servidor.ejemplo.com',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api-crm/, '/OpenAO/APIWB/crm/api'),
      },
    },
  },
})