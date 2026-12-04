import { pool } from './db/pool.js'

export async function resolveUser(req, reply) {
  const username = req.headers['remote-user']
  const uuid = req.headers['remote-uuid']

  const groups = (req.headers['remote-groups'] ?? '')
    .split(',')
    .map(group => group.trim())

  // Anonymous visitor
  if (!username) return

  if (!groups.includes('admins') && !groups.includes('recipiz')) {
    return reply.code(403).send({
      error: 'Access denied'
    })
  }

  if (!uuid) {
    return reply.code(503).send({
      error: 'Missing identity UUID'
    })
  }

  try {
    let result = await pool.query(`
      SELECT user_id, username
      FROM users
      WHERE ldap_uuid = $1
    `, [uuid])

    if (result.rowCount === 0) {
      await pool.query(`
        INSERT INTO users (username, ldap_uuid)
        VALUES ($1, $2)
        ON CONFLICT (ldap_uuid) DO NOTHING
      `, [username, uuid])

      result = await pool.query(`
        SELECT user_id, username
        FROM users
        WHERE ldap_uuid = $1
      `, [uuid])
    }

    req.user = {
      ...result.rows[0],
      isAdmin: groups.includes('admins')
    }

  } catch (error) {
    if (error.code === '23505') {
      return reply.code(409).send({
        error: 'Existing account requires migration'
      })
    }

    throw error
  }
}

export async function requireAuth(req, reply) {
  if (!req.user) {
    return reply.code(401).send({
      error: 'Authentification requise'
    })
  }
}
