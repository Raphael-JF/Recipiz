import Fastify from 'fastify'
import { sameOrigin } from './auth/proxy.js'

import cors from '@fastify/cors'
import rateLimit from '@fastify/rate-limit'
import registerGetRoutes from './routes/get/index.js'
import registerPostRoutes from './routes/post.js'
import registerPutRoutes from './routes/put.js'
import registerDeleteRoutes from './routes/delete.js'
import registerUserRoutes from './routes/user.js'

const fastify = Fastify({ logger: true, trustProxy: '127.0.0.1' })
fastify.decorateRequest('user', null)
fastify.addHook('onRequest', sameOrigin)

fastify.register(cors, {
    origin: 'https://' + process.env.RECIPIZ_FRONTEND_URL,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS']
})

fastify.register(rateLimit, {
    global: true,
    max: 200,
    timeWindow: '1 minute'
})

// Enregistrer les routes
registerGetRoutes(fastify)
registerPostRoutes(fastify)
registerPutRoutes(fastify)
registerDeleteRoutes(fastify)
registerUserRoutes(fastify)

fastify.listen({ host: '127.0.0.1', port: Number(process.env.RECIPIZ_BACKEND_PORT) }, err => {
    if (err) {
        fastify.log.error(err)
        process.exit(1)
    }
})


