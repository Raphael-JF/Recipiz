import users from './users.json'

export function getUser(req) {
  const username = (req.headers.cookie ?? '')
    .split(';')
    .map(cookie => cookie.trim())
    .find(cookie => cookie.startsWith('dev_user='))
    ?.slice('dev_user='.length)

  if (!username || !Object.hasOwn(users, username))
    return null

  return {
    username,
    ...users[username]
  }
}

export function mockAuth() {
  return {
    name: 'mock-auth',

    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const url = new URL(req.url, 'http://localhost')

        if (url.pathname === '/_auth/login') {
          const username = url.searchParams.get('user')

          if (username === null) {
            res.setHeader('Content-Type', 'text/html; charset=utf-8')

            return res.end(`
              <h1>Recipiz - Mock authentication</h1>
              ${Object.keys(users).map(name => `
                <p>
                  <a href="/_auth/login?user=${name}">
                    Connexion : ${name}
                  </a>
                </p>
              `).join('')}
            `)
          }

          if (!Object.hasOwn(users, username)) {
            res.statusCode = 400
            return res.end('Unknown user')
          }

          res.setHeader(
            'Set-Cookie',
            `dev_user=${username}; Path=/; HttpOnly; SameSite=Lax`
          )

          res.writeHead(302, { Location: '/' })
          return res.end()
        }

        if (url.pathname === '/_auth/logout') {
          res.setHeader(
            'Set-Cookie',
            'dev_user=; Path=/; Max-Age=0; HttpOnly; SameSite=Lax'
          )

          res.writeHead(302, { Location: '/' })
          return res.end()
        }

        if (url.pathname === '/_auth/me') {
          const user = getUser(req)

          res.setHeader('Content-Type', 'application/json')
          res.setHeader('Cache-Control', 'no-store')

          return res.end(JSON.stringify({
            authenticated: user !== null,
            authorized: user !== null,
            ...user
          }))
        }

        next()
      })
    }
  }
}
