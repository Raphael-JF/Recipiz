import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import { fileURLToPath, URL } from 'node:url'

export default defineConfig(async ({ command }) => ({
  plugins: [vue(), ...(command === 'serve' ? [(await import('../dev/mock-authelia.mjs')).default()] : [])],
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) }
  },
  server: {
    host: '127.0.0.1',
    port: 5173,
    strictPort: true
  }
}))
