import { broker, resolveUser, safeRedirect, origin } from '../auth/proxy.js'

export default function registerUserRoutes(fastify) {
  fastify.post('/auth/register', {
    config: { rateLimit: { max: 8, timeWindow: '10 minutes' } }
  }, async (request, reply) => {
    const { username, password } = request.body ?? {}
    try {
      const result = await broker('/register', { username, password })
      return reply.code(result.status).send(result.data)
    } catch {
      return reply.code(503).send({ error: 'Inscription indisponible' })
    }
  })

  fastify.get('/auth/login', { preHandler: resolveUser }, async (request, reply) => {
    return reply.redirect(safeRedirect(request.query.redirect))
  })

  fastify.get('/auth/logout', async (request, reply) => {
    const url = new URL('/logout', process.env.RECIPIZ_AUTH_PORTAL)

    url.searchParams.set(
      'rd',
      origin + '/'
    )

    return reply.redirect(url.href)
  })

  fastify.get('/auth/me', { preHandler: resolveUser }, async (request, reply) => {
    return reply.header('Cache-Control', 'no-store').send(request.user)
  })
}
