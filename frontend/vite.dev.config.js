import { defineConfig, mergeConfig } from 'vite'
import baseConfig from './vite.config.js'
import mockAuthelia from '../dev/mock-authelia.mjs'

export default mergeConfig(baseConfig, defineConfig({
  plugins: [mockAuthelia()],

  server: {
    host: '127.0.0.1',
    port: 5173,
    strictPort: true
  }
}))
