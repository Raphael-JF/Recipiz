import baseConfig from '../frontend/vite.config.js'
import { getUser, mockAuth } from './mock-auth.js'

export default {
  ...baseConfig,

  plugins: [
    ...baseConfig.plugins,
    mockAuth()
  ],

  server: {
    host: '127.0.0.1',
    port: 5173,
    strictPort: true,

    proxy: {
      '/api': {
        target: 'http://127.0.0.1:3000',

        rewrite: path => path.replace(/^\/api/, ''),

        configure(proxy) {
          proxy.on('proxyReq', (proxyReq, req) => {
            const user = getUser(req)

            for (const header of proxyReq.getHeaderNames()) {
              if (header.startsWith('remote-')) {
                proxyReq.removeHeader(header)
              }
            }

            if (user) {
              proxyReq.setHeader('remote-user', user.username)
              proxyReq.setHeader('remote-uuid', user.uuid)
              proxyReq.setHeader(
                'remote-groups',
                user.groups.join(',')
              )
            }
          })
        }
      }
    }
  }
}
