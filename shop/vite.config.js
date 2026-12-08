import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
  base: '/',

  plugins: [react()],

  envPrefix: ['VITE_', 'NEXT_PUBLIC_'],

  server: {
    host: '0.0.0.0',
    port: 5173,
    strictPort: true,
    proxy: {
      '/api/rag': {
        target: process.env.RAG_API_PROXY_TARGET || 'http://localhost:3001',
        changeOrigin: true,
        rewrite: () => '/assistent',
      },
    },
  },
})