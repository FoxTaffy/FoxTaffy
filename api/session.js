// Админ-сессия: подписанная cookie, лимит попыток входа, отзыв при выходе.
import crypto from 'node:crypto'
import { ADMIN_SECRET_CODE, ADMIN_SESSION_SECRET, API_KEY, cookieSecure, isAllowedOrigin } from './config.js'
import { base64url, safeEqual, sha256, signValue } from './crypto.js'

const ADMIN_COOKIE_NAME = 'foxtaffy_admin_session'
const ADMIN_SESSION_TTL_SEC = 60 * 60 * 12
const LOGIN_LOCK_MS = 15 * 60 * 1000
const LOGIN_MAX_ATTEMPTS = 5
const loginAttempts = new Map()

const adminCookieOptions = {
  httpOnly: true,
  sameSite: 'strict',
  secure: cookieSecure,
  path: '/',
  maxAge: ADMIN_SESSION_TTL_SEC * 1000
}

// Очистка устаревших записей brute-force каждые 30 минут.
// Удаляем все записи, у которых блокировка истекла (lockedUntil < now).
// Важно: без этой проверки entries с attempts > 0 и истёкшим lockedUntil
// никогда не удалялись бы (старое условие требовало attempts === 0).
setInterval(() => {
  const now = Date.now()
  for (const [ip, state] of loginAttempts) {
    if (state.lockedUntil < now) {
      loginAttempts.delete(ip)
    }
  }
}, 30 * 60 * 1000)

const parseCookies = (req) => {
  const cookieHeader = req.headers.cookie || ''
  return cookieHeader
    .split(';')
    .map(part => part.trim())
    .filter(Boolean)
    .reduce((acc, part) => {
      const [name, ...rest] = part.split('=')
      // битая %-последовательность в чужой cookie не должна ронять запрос с 500
      try { acc[name] = decodeURIComponent(rest.join('=')) } catch { /* пропускаем */ }
      return acc
    }, {})
}

const createAdminSessionToken = () => {
  const now = Math.floor(Date.now() / 1000)
  const payload = {
    iat: now,
    exp: now + ADMIN_SESSION_TTL_SEC,
    scope: 'admin',
    marker: sha256(ADMIN_SECRET_CODE).slice(0, 16)
  }

  payload.jti = crypto.randomUUID()
  const body = JSON.stringify(payload)
  return `${base64url(body)}.${signValue(body, ADMIN_SESSION_SECRET)}`
}

// Отозванные выходом токены: jti → когда истечёт. Живут не дольше самого токена
const revokedSessions = new Map()

/** Содержимое действующего токена или null. */
const readAdminSessionToken = (token) => {
  if (!token || !ADMIN_SECRET_CODE || !ADMIN_SESSION_SECRET) return null

  const [encodedPayload, signature] = token.split('.')
  if (!encodedPayload || !signature) return null

  // Подпись проверяется по полученным байтам, и только потом они разбираются
  const body = Buffer.from(encodedPayload, 'base64url').toString('utf8')
  if (!safeEqual(signature, signValue(body, ADMIN_SESSION_SECRET))) return null

  let payload
  try {
    payload = JSON.parse(body)
  } catch {
    return null
  }
  if (payload.scope !== 'admin') return null
  if (payload.marker !== sha256(ADMIN_SECRET_CODE).slice(0, 16)) return null
  if (!payload.exp || payload.exp < Math.floor(Date.now() / 1000)) return null
  if (revokedSessions.has(payload.jti)) return null

  return payload
}

const getAdminAttemptState = (req) => {
  const ip = req.ip || req.socket.remoteAddress || 'unknown'
  const state = loginAttempts.get(ip) || { attempts: 0, lockedUntil: 0 }

  if (state.lockedUntil && state.lockedUntil < Date.now()) {
    state.attempts = 0
    state.lockedUntil = 0
    loginAttempts.set(ip, state)
  }

  return { ip, state }
}

const adminSession = (req) => readAdminSessionToken(parseCookies(req)[ADMIN_COOKIE_NAME])
const hasValidAdminSession = (req) => !!adminSession(req)

export const requireAdmin = (req, res, next) => {
  if (!hasValidAdminSession(req)) {
    return res.status(401).json({ error: 'Admin authentication required' })
  }

  next()
}

export const requireApiKeyOrAdmin = (req, res, next) => {
  // api_key принимается ТОЛЬКО из заголовка, не из query string.
  // Ключи в URL попадают в access-логи сервера, историю браузера и Referer-заголовки.
  const key = req.headers['x-api-key']
  if (API_KEY && safeEqual(key, API_KEY)) {
    return next()
  }

  if (hasValidAdminSession(req)) {
    return next()
  }

  return res.status(401).json({ error: 'Unauthorized' })
}

export const ensureAllowedOrigin = (req, res) => {
  if (isAllowedOrigin(req.headers.origin)) return true
  res.status(403).json({ error: 'Forbidden origin' })
  return false
}

export function registerSession(app) {
  app.get('/upload/admin/session', (req, res) => {
    res.json({ authenticated: hasValidAdminSession(req) })
  })

  app.post('/upload/admin/login', (req, res) => {
    if (!ensureAllowedOrigin(req, res)) return

    if (!ADMIN_SECRET_CODE || !ADMIN_SESSION_SECRET) {
      return res.status(503).json({ error: 'Admin auth is not configured' })
    }

    const { ip, state } = getAdminAttemptState(req)
    if (state.lockedUntil > Date.now()) {
      const retryAfter = Math.ceil((state.lockedUntil - Date.now()) / 1000)
      return res.status(429).json({ error: 'Too many attempts', retryAfter })
    }

    if (!safeEqual(String(req.body?.code ?? '').trim(), ADMIN_SECRET_CODE)) {
      state.attempts += 1
      if (state.attempts >= LOGIN_MAX_ATTEMPTS) {
        state.lockedUntil = Date.now() + LOGIN_LOCK_MS
      }
      loginAttempts.set(ip, state)

      if (state.lockedUntil) {
        const retryAfter = Math.ceil((state.lockedUntil - Date.now()) / 1000)
        return res.status(429).json({ error: 'Too many attempts', retryAfter })
      }

      return res.json({ ok: false, error: 'Invalid admin code' })
    }

    loginAttempts.set(ip, { attempts: 0, lockedUntil: 0 })
    res.cookie(ADMIN_COOKIE_NAME, createAdminSessionToken(), adminCookieOptions)
    res.json({ ok: true })
  })

  app.post('/upload/admin/logout', (req, res) => {
    if (!ensureAllowedOrigin(req, res)) return

    const session = adminSession(req)
    if (session?.jti) revokedSessions.set(session.jti, session.exp)
    for (const [jti, exp] of revokedSessions) {
      if (exp < Date.now() / 1000) revokedSessions.delete(jti)
    }

    const { maxAge: _maxAge, ...options } = adminCookieOptions
    res.clearCookie(ADMIN_COOKIE_NAME, options)
    res.json({ ok: true })
  })
}
