import { broker, resolveUser, safeRedirect } from '../auth/proxy.js'

export default function registerUserRoutes(fastify) {
  fastify.post('/auth/register', {
    config: { rateLimit: { max: 8, timeWindow: '10 minutes' } }
  }, async (request, reply) => {
    const { username, email, password, code, action } = request.body ?? {}
    if (!['start', 'finish'].includes(action)) {
      return reply.code(400).send({ error: 'Requête invalide' })
    }
    try {
      const result = await broker('/register', { username, email, password, code, action })
      return reply.code(result.status).send(result.data)
    } catch {
      return reply.code(503).send({ error: 'Inscription indisponible' })
    }
  })

  fastify.get('/auth/login', { preHandler: resolveUser }, async (request, reply) => {
    return reply.redirect(safeRedirect(request.query.redirect))
  })

  fastify.get('/auth/logout', async (request, reply) => {
    return reply.redirect(new URL('/logout', process.env.RECIPIZ_AUTH_PORTAL).href)
  })

  fastify.get('/auth/me', { preHandler: resolveUser }, async (request, reply) => {
    return reply.header('Cache-Control', 'no-store').send(request.user)
  })
}
