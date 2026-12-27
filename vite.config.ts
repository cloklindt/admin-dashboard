import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig(({ mode }) => ({
  plugins: [react()],
  // The hosted catalog relies on Vercel Authentication. Never bundle local telemetry.
  ...(mode === 'hosted' ? {
    publicDir: false,
    build: { rollupOptions: { input: ['index.html', 'graph/index.html'] } },
  } : {}),
  server: {
    port: 5175,
    proxy: {
      '/api': 'http://localhost:8000',
    },
  },
}))
