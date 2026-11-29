import { pool } from '../db/pool.js'
import argon2 from 'argon2'
import * as creation from '../db/creation.js'

import * as oidc from 'openid-client'
import {
  getOidcConfig,
  redirectUri
} from '../auth/oidc.js'

export default function registerUserRoutes(fastify) { 

  fastify.post('/auth/register', async (request, reply) => {
    const { username, password } = request.body

    if (
      typeof username !== 'string' ||
      username.length < 3 ||
      username.length > 30 ||
      typeof password !== 'string' ||
      password.length > 128
    ) {
      return reply.code(400).send({ error: 'Identifiants invalides' })
    }

    try {
      const passwordHash = await argon2.hash(password)
      await creation.registerUser(pool, username, passwordHash)
    } catch (err) {
      if (err.code === '23505') {
        return reply.code(409).send({ error: 'Nom déjà utilisé' })
      }
      console.log(err);
    }

    return reply.code(201).send({ message: 'Compte créé' })
  })

  fastify.post('/auth/login', async (request, reply) => {
    const { username, password } = request.body

    if (typeof username !== 'string' || typeof password !== 'string') {
      return reply.code(400).send({ error: 'Requête invalide' })
    }

    const result = await pool.query(
      'SELECT user_id, username, password_hash FROM users WHERE username = $1',
      [username]
    )

    const user = result.rows[0]

    if (!user || !(await argon2.verify(user.password_hash, password))) {
      return reply.code(401).send({ error: 'Identifiants incorrects' })
    }

    // Nouveau SessionID après authentification :
    // évite de conserver un identifiant de session préexistant.
    await request.session.regenerate()
    request.session.userId = user.user_id

    return reply.send({user_id: user.user_id, username: user.username})
  })

  fastify.get('/auth/logout', async (request, reply) => {

    await request.session.destroy()

    return reply.send({ message: 'Déconnecté' })
  })


  fastify.get('/auth/me', async (request, reply) => {

    if (!request.session.userId) {
      return reply.code(401).send({ error: 'Non connecté' })
    }

    const result = await pool.query(
      'SELECT user_id, username FROM users WHERE user_id = $1',
      [request.session.userId]
    )

    const user = result.rows[0]

    if (!user) {
      await request.session.destroy()
      return reply.code(401).send({ error: 'Non connecté' })
    }

    return reply.send(user)
  })



  fastify.get('/auth/login', async (request, reply) => {
    const config = await getOidcConfig()

    const verifier = oidc.randomPKCECodeVerifier()
    const challenge =
      await oidc.calculatePKCECodeChallenge(verifier)

    const state = oidc.randomState()
    const nonce = oidc.randomNonce()

    request.session.oidc = {
      verifier,
      state,
      nonce
    }

    const url = oidc.buildAuthorizationUrl(config, {
      redirect_uri: redirectUri,
      scope: 'openid profile email groups',
      code_challenge: challenge,
      code_challenge_method: 'S256',
      state,
      nonce
    })

    await request.session.save()

    return reply.redirect(url.href)
  })
  fastify.get('/auth/callback', async (request, reply) => {
    const pending = request.session.oidc

    if (!pending) {
      return reply.code(400).send({
        error: 'Session OIDC absente'
      })
    }

    delete request.session.oidc
    await request.session.save()

    try {
      const config = await getOidcConfig()

      const callback = new URL(redirectUri)
      callback.search = new URL(
        request.url,
        'http://localhost'
      ).search

      const tokens = await oidc.authorizationCodeGrant(
        config,
        callback,
        {
          pkceCodeVerifier: pending.verifier,
          expectedState: pending.state,
          expectedNonce: pending.nonce,
          idTokenExpected: true
        }
      )

      return reply
        .header('Cache-Control', 'no-store')
        .send({
          authenticated: true
        })
    } catch {
      return reply.code(401).send({
        error: 'Authentification OIDC échouée'
      })
    }
  })

}
