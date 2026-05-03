import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

/**
 * Vite config — SPA with env-driven API base for local vs deployed backends.
 */
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: 'http://localhost:5000',
        changeOrigin: true,
      },
    },
  },
})
