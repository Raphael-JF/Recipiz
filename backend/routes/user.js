import { requireAuth } from '../auth.js'

export default function registerUserRoutes(fastify) {

  fastify.get('/auth/me', {
    preHandler: requireAuth
  }, async (request, reply) => {
    return reply.send(request.user)
  })

}
