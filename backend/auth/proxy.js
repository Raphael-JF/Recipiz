import http from 'node:http'
import { pool } from '../db/pool.js'

const socketPath = process.env.RECIPIZ_REGISTRATION_SOCKET
export const origin = new URL(
  /^https?:\/\//.test(process.env.RECIPIZ_FRONTEND_URL)
    ? process.env.RECIPIZ_FRONTEND_URL
    : 'https://' + process.env.RECIPIZ_FRONTEND_URL
).origin

export function broker(path, body) {
  return new Promise((resolve, reject) => {
    if (!socketPath) return reject(new Error('Account broker not configured'))
    const payload = JSON.stringify(body)
    const req = http.request({
      socketPath, path, method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(payload) },
      timeout: 15000
    }, res => {
      let data = ''
      res.setEncoding('utf8')
      res.on('data', chunk => {
        data += chunk
        if (data.length > 16384) req.destroy(new Error('Response too large'))
      })
      res.on('end', () => {
        try { resolve({ status: res.statusCode, data: JSON.parse(data) }) }
        catch (err) { reject(err) }
      })
      res.on('error', reject)
    })
    req.on('timeout', () => req.destroy(new Error('Account broker timeout')))
    req.on('error', reject)
    req.end(payload)
  })
}

export function sameOrigin(req, reply, done) {
  if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method) &&
      req.headers.origin !== origin) {
    return reply.code(403).send({ error: 'Origine non autorisée' })
  }
  done()
}

export async function resolveUser(req, reply) {
  const username = req.headers['remote-user']
  const rawGroups = req.headers['remote-groups']
  if (typeof username !== 'string' || !username ||
      typeof rawGroups !== 'string') {
    return reply.code(401).send({ error: 'Authentification requise' })
  }
  const groups = rawGroups.split(',').map(group => group.trim())
  if (!groups.includes('recipiz') && !groups.includes('admins')) {
    return reply.code(403).send({ error: 'Accès interdit' })
  }

  // LLDAP UUID (not the mutable username) is the account binding.
  const identity = await broker('/identity', { username })
  if (identity.status === 403) return reply.code(403).send({ error: 'Accès interdit' })
  if (identity.status !== 200 || typeof identity.data.uuid !== 'string') {
    return reply.code(503).send({ error: 'Annuaire indisponible' })
  }

  try {
    const result = await pool.query(
      `INSERT INTO users (username, ldap_uuid)
       VALUES ($1, $2)
       ON CONFLICT (ldap_uuid) DO UPDATE SET username = EXCLUDED.username
       RETURNING user_id, username`,
      [username, identity.data.uuid]
    )
    req.user = { ...result.rows[0], isAdmin: groups.includes('admins') }
  } catch (err) {
    if (err.code === '23505') {
      return reply.code(409).send({ error: 'Compte historique à associer par un administrateur' })
    }
    throw err
  }
}

export function safeRedirect(value) {
  if (typeof value !== 'string' || !value.startsWith('/') ||
      value.startsWith('//') || /[\\\x00-\x1f]/.test(value)) return '/'
  const url = new URL(value, origin)
  return url.origin === origin ? url.pathname + url.search + url.hash : '/'
}
