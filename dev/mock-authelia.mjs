import http from 'node:http'
import { randomBytes } from 'node:crypto'

const origin = 'http://127.0.0.1:5173'
const sessions = new Map()
const escape = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
function redirectPath(value) {
  if (!value || !value.startsWith('/') || value.startsWith('//') || value.includes('\\')) return '/'
  const url = new URL(value, origin)
  return url.origin === origin ? url.pathname + url.search + url.hash : '/'
}
function broker(path, body) {
  return new Promise((resolve, reject) => {
    const payload = JSON.stringify(body)
    const req = http.request({ socketPath: process.env.RECIPIZ_REGISTRATION_SOCKET,
      path, method: 'POST', headers: { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(payload) }, timeout: 5000
    }, res => {
      let raw = ''
      res.on('data', c => raw += c)
      res.on('end', () => { try { resolve({ status: res.statusCode, data: JSON.parse(raw) }) } catch (err) { reject(err) } })
      res.on('error', reject)
    })
    req.on('error', reject)
    req.on('timeout', () => req.destroy(Error('Broker timeout')))
    req.end(payload)
  })
}
function loginPage(res, redirect, error = '') {
  res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' })
  res.end(`<!doctype html><html lang="fr"><meta charset="utf-8"><title>Mock Authelia</title>
  <style>body{font:16px system-ui;max-width:420px;margin:10vh auto;padding:20px}label,input,button{display:block;margin:12px 0}input{padding:8px;width:90%}</style>
  <h1>Authelia (DEV)</h1><p>Comptes de test : admin, raph, raph2 — mot de passe : dev-password</p>
  <p role="alert">${escape(error)}</p>
  <form method="post" action="/__dev/login"><input type="hidden" name="rd" value="${escape(redirect)}">
  <label>Pseudo<input name="username" required autocomplete="username"></label>
  <label>Mot de passe<input name="password" type="password" required autocomplete="current-password"></label>
  <button>Connexion</button></form><a href="/register">Créer un compte</a></html>`)
}
export default function mockAuthelia() {
  return {
    name: 'recipiz-dev-auth',
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const url = new URL(req.url, origin)
        const sid = /(?:^|;\s*)recipiz_dev=([a-f0-9]{64})(?:;|$)/.exec(req.headers.cookie || '')?.[1]
        const user = sessions.get(sid)
        const redirect = target => { res.writeHead(302, { Location: target, 'Cache-Control': 'no-store' }); res.end() }
        const fail = (status, error) => { res.writeHead(status, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }); res.end(JSON.stringify({ error })) }
        try {
          if (url.pathname === '/__dev/login') {
            if (req.method === 'GET') return loginPage(res, redirectPath(url.searchParams.get('rd')))
            if (req.method !== 'POST' || req.headers.origin !== origin) return fail(403, 'Forbidden')
            let raw = ''
            for await (const chunk of req) { raw += chunk; if (raw.length > 8192) return fail(413, 'Too large') }
            const form = new URLSearchParams(raw)
            const rd = redirectPath(form.get('rd'))
            const result = await broker('/login', { username: form.get('username'), password: form.get('password') })
            if (result.status !== 200) return loginPage(res, rd, 'Identifiants incorrects')
            const id = randomBytes(32).toString('hex')
            if (sid) sessions.delete(sid)
            sessions.set(id, result.data)
            res.setHeader('Set-Cookie', 'recipiz_dev=' + id + '; Path=/; HttpOnly; SameSite=Lax')
            return redirect(rd)
          }
          if (url.pathname === '/logout') {
            if (sid) sessions.delete(sid)
            res.setHeader('Set-Cookie', 'recipiz_dev=; Path=/; Max-Age=0; HttpOnly; SameSite=Lax')
            return redirect('/')
          }
          if (!url.pathname.startsWith('/api/')) return next()
          const publicRead = ['GET','HEAD'].includes(req.method) &&
            /^\/api\/(recipes(?:\/\d+)?|matchingRecipes|matchingIngredients|matchingTags|auth\/logout)$/.test(url.pathname)
          const publicRegister = req.method === 'POST' && url.pathname === '/api/auth/register'
          const isPublic = publicRead || publicRegister
          if (!isPublic && !user) {
            if (req.method === 'GET' && url.pathname === '/api/auth/login')
              return redirect('/__dev/login?rd=' + encodeURIComponent(redirectPath(url.searchParams.get('redirect'))))
            return fail(401, 'Authentification requise')
          }
          const headers = { ...req.headers }
          for (const name of ['remote-user','remote-groups','remote-email','remote-name','cookie','x-forwarded-for','x-forwarded-host','x-forwarded-proto']) delete headers[name]
          if (!isPublic && user) { headers['remote-user'] = user.username; headers['remote-groups'] = user.groups.join(',') }
          const upstream = http.request({ hostname: '127.0.0.1', port: Number(process.env.RECIPIZ_BACKEND_PORT || 3000),
            path: req.url.slice(4), method: req.method, headers }, response => {
            res.writeHead(response.statusCode, response.headers); response.pipe(res)
          })
          upstream.on('error', () => { if (!res.headersSent) fail(502, 'Backend indisponible'); else res.destroy() })
          req.pipe(upstream)
        } catch { if (!res.headersSent) fail(503, 'Mock indisponible'); else res.destroy() }
      })
    }
  }
}
