import http from 'node:http'
import { randomUUID, randomBytes, scryptSync, timingSafeEqual } from 'node:crypto'
import { chmodSync, existsSync, unlinkSync, lstatSync } from 'node:fs'
import { seedUsers } from './accounts.mjs'

const socket = process.env.RECIPIZ_REGISTRATION_SOCKET
if (!socket) throw Error('Missing development socket')
const users = new Map()
function add(username, password, uuid, groups) {
  const salt = randomBytes(16)
  users.set(username, { uuid, groups, salt, hash: scryptSync(password, salt, 64) })
}
for (const u of seedUsers) add(u.username, u.password, u.uuid, u.groups)

const server = http.createServer(async (req, res) => {
  const send = (status, data) => {
    res.writeHead(status, { 'Content-Type': 'application/json' })
    res.end(JSON.stringify(data))
  }
  try {
    if (req.method !== 'POST') return send(405, {})
    let raw = ''
    for await (const chunk of req) {
      raw += chunk
      if (raw.length > 8192) return send(413, {})
    }
    const { username, password } = JSON.parse(raw)
    const user = users.get(username)
    if (req.url === '/identity') return user
      ? send(200, { uuid: user.uuid, groups: user.groups })
      : send(403, { error: 'Accès interdit' })
    if (req.url === '/login') {
      if (!user || typeof password !== 'string' || password.length > 128 ||
          !timingSafeEqual(user.hash, scryptSync(password, user.salt, 64)))
        return send(401, { error: 'Identifiants incorrects' })
      return send(200, { username, groups: user.groups })
    }
    if (req.url === '/register') {
      if (typeof username !== 'string' || !/^[a-z0-9][a-z0-9_.-]{2,29}$/.test(username) ||
          typeof password !== 'string' || password.length < 12 || password.length > 128)
        return send(400, { error: 'Identifiants invalides' })
      if (user) return send(409, { error: 'Compte non disponible' })
      add(username, password, randomUUID(), ['recipiz'])
      return send(201, { message: 'Compte créé' })
    }
    return send(404, {})
  } catch { return send(400, { error: 'Requête invalide' }) }
})
if (existsSync(socket)) {
  if (!lstatSync(socket).isSocket()) throw Error('Refusing to replace a non-socket')
  throw Error('Development socket already exists')
}
server.listen(socket, () => { chmodSync(socket, 0o600); console.log('Mock broker ready') })
for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => server.close(() => {
  if (existsSync(socket)) unlinkSync(socket)
  process.exit(0)
}))
