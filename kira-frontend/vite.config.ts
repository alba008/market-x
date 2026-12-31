import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

const proxy = {
  '/api': {
    target: 'https://api.makutanoni.com',
    changeOrigin: true,
    secure: true,
  },
  '/graphql': {
    target: 'https://api.makutanoni.com',
    changeOrigin: true,
    secure: true,
  },
}

export default defineConfig({
  plugins: [react()],
  server: {
    proxy,
  },
  preview: {
    proxy,
  },
})
