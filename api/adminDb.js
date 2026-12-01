// Запись в базу: админские запросы уходят в PostgREST с ролью app_admin.
import { PGRST_JWT_SECRET, PGRST_URL } from './config.js'
import { base64url, signValue } from './crypto.js'
import { ensureAllowedOrigin, requireAdmin } from './session.js'

const createJwt = (payload, secret) => {
  const header = { alg: 'HS256', typ: 'JWT' }
  const encodedHeader = base64url(JSON.stringify(header))
  const encodedPayload = base64url(JSON.stringify(payload))
  const signature = signValue(`${encodedHeader}.${encodedPayload}`, secret)
  return `${encodedHeader}.${encodedPayload}.${signature}`
}

const createPostgrestServiceToken = () => {
  if (!PGRST_JWT_SECRET) {
    throw new Error('PGRST_JWT_SECRET is not configured')
  }

  const now = Math.floor(Date.now() / 1000)
  return createJwt({ role: 'app_admin', iat: now, exp: now + 300 }, PGRST_JWT_SECRET)
}

// Прокси ходит в PostgREST с правами app_admin, поэтому пускаем только к известным таблицам.
const ADMIN_DB_TABLES = new Set([
  'persons', 'fursonas', 'tags', 'arts', 'art_collaborators', 'art_fursonas', 'art_tags',
  'cons', 'con_links', 'con_features', 'con_photos', 'con_purchases'
])

export function registerAdminDb(app) {
  app.all('/upload/admin/db/:table', requireAdmin, async (req, res) => {
    if (!ensureAllowedOrigin(req, res)) return

    if (!ADMIN_DB_TABLES.has(req.params.table)) {
      return res.status(404).json({ error: 'Unknown table' })
    }

    try {
      const proxyPath = req.originalUrl.replace(/^\/upload\/admin\/db\//, '')
      const targetUrl = `${PGRST_URL}/${proxyPath}`
      const token = createPostgrestServiceToken()

      const headers = {
        Authorization: `Bearer ${token}`,
        Accept: req.headers.accept || 'application/json'
      }

      if (req.headers.prefer) {
        headers.Prefer = req.headers.prefer
      }

      const isBodyMethod = !['GET', 'HEAD'].includes(req.method)
      if (isBodyMethod) {
        headers['Content-Type'] = 'application/json'
      }

      const response = await fetch(targetUrl, {
        method: req.method,
        headers,
        body: isBodyMethod ? JSON.stringify(req.body ?? {}) : undefined
      })

      const contentType = response.headers.get('content-type')
      const text = await response.text()

      if (contentType) {
        res.setHeader('Content-Type', contentType)
      }

      res.status(response.status).send(text)
    } catch (error) {
      console.error('Admin DB proxy error:', error)
      res.status(500).json({ error: error.message || 'Admin DB proxy failed' })
    }
  })
}
