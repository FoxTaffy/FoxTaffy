// ================================================
// FOXTAFFY.GAY — Upload + Admin API
// Безопасная загрузка файлов и серверная админ-аутентификация
// ================================================

import crypto from 'node:crypto'
import express from 'express'
import cors from 'cors'
import busboy from 'busboy'
import { mkdir, readdir, rm, stat, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { registerSeo } from './seo.js'

const isProduction = process.env.NODE_ENV === 'production'

if (isProduction) {
  const missing = ['ADMIN_SESSION_SECRET', 'ALLOWED_ORIGIN', 'PGRST_JWT_SECRET']
    .filter(name => !process.env[name] || process.env[name] === '*')
  if (missing.length) {
    console.error(`Refusing to start: set ${missing.join(', ')} in production`)
    process.exit(1)
  }
}

const app = express()
app.set('trust proxy', 1)
const PORT = process.env.PORT || 3002

// Файлы лежат на диске: <STORAGE_DIR>/<bucket>/<key>, публично их отдаёт nginx как /media/.
const STORAGE_DIR = path.resolve(process.env.STORAGE_DIR || '../storage')

const MAX_UPLOAD_BYTES = 50 * 1024 * 1024
const ALLOWED_BUCKETS = new Set(['convent', 'gallery'])

const ALLOWED_MIME_TYPES = new Set([
  'image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp', 'image/avif'
])

// Сигнатуры (magic bytes): Content-Type приходит от клиента и не доказывает,
// что внутри действительно картинка.
const looksLikeImage = (buf) => {
  if (buf.length < 12) return false
  const head = buf.subarray(0, 12)
  const startsWith = (...bytes) => bytes.every((b, i) => head[i] === b)
  return startsWith(0xff, 0xd8, 0xff) ||                       // JPEG
    startsWith(0x89, 0x50, 0x4e, 0x47) ||                      // PNG
    startsWith(0x47, 0x49, 0x46, 0x38) ||                      // GIF
    (startsWith(0x52, 0x49, 0x46, 0x46) && head.toString('ascii', 8, 12) === 'WEBP') ||
    head.toString('ascii', 4, 8) === 'ftyp'                    // AVIF
}

// Ключ объекта: только безопасные символы и ни одного сегмента '.' или '..'.
// Прежняя версия вырезала '../' один раз, и '....//' снова превращалось в '../'.
const SAFE_PATH_RE = /^[a-zA-Z0-9/_\-. ]+$/
const sanitizePath = (raw) => {
  if (!raw || typeof raw !== 'string') return null
  const normalized = raw.replace(/^\/+/, '')
  if (!SAFE_PATH_RE.test(normalized)) return null
  return normalized.split('/').some(seg => seg === '' || seg === '.' || seg === '..') ? null : normalized
}

// nginx выбирает Content-Type по расширению: без проверки картинка с именем x.html
// отдавалась бы как страница и могла выполнить скрипт на домене сайта.
const IMAGE_EXTENSION_RE = /\.(jpe?g|png|gif|webp|avif)$/i

// bucket уже проверен по списку, key прошёл sanitizePath
const filePath = (bucket, key) => path.join(STORAGE_DIR, bucket, key)

const storage = {
  publicUrl: (bucket, key) => `/media/${bucket}/${encodeURI(key)}`,

  async put(bucket, key, body) {
    const target = filePath(bucket, key)
    await mkdir(path.dirname(target), { recursive: true, mode: 0o755 })
    await writeFile(target, body, { mode: 0o644 })
  },

  async remove(bucket, keys) {
    await Promise.all(keys.map(key => rm(filePath(bucket, key), { force: true })))
  },

  /** Все файлы внутри папки prefix; name — путь относительно неё. */
  async list(bucket, prefix, limit) {
    const folder = prefix.replace(/\/+$/, '')
    const safe = folder ? sanitizePath(folder) : ''
    if (safe === null) return []
    const root = filePath(bucket, safe)
    const entries = await readdir(root, { recursive: true, withFileTypes: true })
      .catch(error => { if (error.code === 'ENOENT') return []; throw error })

    return Promise.all(entries.filter(entry => entry.isFile()).slice(0, limit).map(async entry => {
      const full = path.join(entry.parentPath, entry.name)
      const info = await stat(full)
      const name = path.relative(root, full)
      return { name, id: name, size: info.size, updated_at: info.mtime.toISOString() }
    }))
  }
}

const requireKnownBucket = (req, res, next) => {
  if (!ALLOWED_BUCKETS.has(req.params.bucket)) {
    return res.status(404).json({ error: `Bucket "${req.params.bucket}" not found` })
  }
  next()
}

const normalizeAdminCode = (value) => String(value ?? '').trim()

const API_KEY = process.env.UPLOAD_API_KEY || ''
const ALLOWED_ORIGIN = process.env.ALLOWED_ORIGIN || '*'
const ADMIN_SECRET_CODE = normalizeAdminCode(process.env.ADMIN_SECRET_CODE)
// Секрет сессии обязателен и независим от PGRST_JWT_SECRET / admin-кода:
// переиспользование ключей позволило бы подделывать токены одного контура через другой.
const ADMIN_SESSION_SECRET = process.env.ADMIN_SESSION_SECRET || ''
const PGRST_URL = process.env.PGRST_URL || 'http://localhost:3001'
const PGRST_JWT_SECRET = process.env.PGRST_JWT_SECRET || ''

const ADMIN_COOKIE_NAME = 'foxtaffy_admin_session'
const ADMIN_SESSION_TTL_SEC = 60 * 60 * 12
const LOGIN_LOCK_MS = 15 * 60 * 1000
const LOGIN_MAX_ATTEMPTS = 5
const loginAttempts = new Map()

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

const allowedOrigins = ALLOWED_ORIGIN === '*'
  ? ['*']
  : ALLOWED_ORIGIN.split(',').map(origin => origin.trim()).filter(Boolean)

const cookieSecure = process.env.ADMIN_COOKIE_SECURE
  ? process.env.ADMIN_COOKIE_SECURE === 'true'
  : isProduction

const base64url = (input) => Buffer.from(input).toString('base64url')
const fromBase64url = (input) => Buffer.from(input, 'base64url').toString('utf8')
const sha256 = (value) => crypto.createHash('sha256').update(value).digest('hex')
const signValue = (value, secret) => crypto.createHmac('sha256', secret).update(value).digest('base64url')

const createJwt = (payload, secret) => {
  const header = { alg: 'HS256', typ: 'JWT' }
  const encodedHeader = base64url(JSON.stringify(header))
  const encodedPayload = base64url(JSON.stringify(payload))
  const signature = signValue(`${encodedHeader}.${encodedPayload}`, secret)
  return `${encodedHeader}.${encodedPayload}.${signature}`
}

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

const isAllowedOrigin = (origin) => {
  if (!origin) return true
  if (!isProduction && /^https?:\/\/localhost(?::\d+)?$/.test(origin)) return true
  if (!isProduction && /^https?:\/\/127\.0\.0\.1(?::\d+)?$/.test(origin)) return true
  if (allowedOrigins.includes('*')) return true
  return allowedOrigins.includes(origin)
}

const ensureAllowedOrigin = (req, res) => {
  const origin = req.headers.origin
  if (!isAllowedOrigin(origin)) {
    res.status(403).json({ error: 'Forbidden origin' })
    return false
  }
  return true
}

const setSecurityHeaders = (_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff')
  res.setHeader('X-Frame-Options', 'DENY')
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin')
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()')
  next()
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
  const body = fromBase64url(encodedPayload)
  // safeEqual сравнивает длину в байтах: не-ASCII подпись роняла timingSafeEqual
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

const requireAdmin = (req, res, next) => {
  if (!hasValidAdminSession(req)) {
    return res.status(401).json({ error: 'Admin authentication required' })
  }

  next()
}

const safeEqual = (a, b) => {
  const left = Buffer.from(String(a ?? ''))
  const right = Buffer.from(String(b ?? ''))
  return left.length === right.length && crypto.timingSafeEqual(left, right)
}

const requireApiKeyOrAdmin = (req, res, next) => {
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

const adminCookieOptions = {
  httpOnly: true,
  sameSite: 'strict',
  secure: cookieSecure,
  path: '/',
  maxAge: ADMIN_SESSION_TTL_SEC * 1000
}

const createPostgrestServiceToken = () => {
  if (!PGRST_JWT_SECRET) {
    throw new Error('PGRST_JWT_SECRET is not configured')
  }

  const now = Math.floor(Date.now() / 1000)
  return createJwt({ role: 'app_admin', iat: now, exp: now + 300 }, PGRST_JWT_SECRET)
}

app.use(setSecurityHeaders)
app.use(cors({
  origin(origin, callback) {
    if (isAllowedOrigin(origin)) {
      callback(null, true)
      return
    }

    callback(new Error('Not allowed by CORS'))
  },
  credentials: true,
  methods: ['GET', 'POST', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'X-API-Key', 'Authorization', 'Prefer']
}))
app.use(express.json({ limit: '10mb' }))

app.get('/health', (_req, res) => res.json({ ok: true }))

registerSeo(app, { pgrstUrl: PGRST_URL, distDir: path.resolve(process.env.DIST_DIR || '../dist') })

// В проде /media/ отдаёт nginx; это нужно для локальной разработки без него.
if (!isProduction) app.use('/media', express.static(STORAGE_DIR))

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

  const submittedCode = normalizeAdminCode(req.body?.code)
  const expected = Buffer.from(ADMIN_SECRET_CODE)
  const received = Buffer.from(submittedCode)
  const isMatch = expected.length === received.length && crypto.timingSafeEqual(expected, received)

  if (!isMatch) {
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

  res.clearCookie(ADMIN_COOKIE_NAME, {
    httpOnly: true,
    sameSite: 'strict',
    secure: cookieSecure,
    path: '/'
  })
  res.json({ ok: true })
})

// Прокси ходит в PostgREST с правами app_admin, поэтому пускаем только к известным таблицам.
const ADMIN_DB_TABLES = new Set([
  'persons', 'fursonas', 'tags', 'arts', 'art_collaborators', 'art_fursonas', 'art_tags',
  'cons', 'con_links', 'con_features', 'con_photos', 'con_purchases'
])

app.all('/upload/admin/db/:table', requireAdmin, async (req, res) => {
  if (!ensureAllowedOrigin(req, res)) return

  if (!ADMIN_DB_TABLES.has(req.params.table)) {
    return res.status(404).json({ error: 'Unknown table' })
  }

  try {
    const proxyPath = req.originalUrl.replace(/^\/upload\/admin\/db\//, '')
    const targetUrl = `${PGRST_URL.replace(/\/$/, '')}/${proxyPath}`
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

app.post('/upload/:bucket', requireApiKeyOrAdmin, requireKnownBucket, async (req, res) => {
  if (!ensureAllowedOrigin(req, res)) return

  const { bucket } = req.params

  let requestedPath = null
  let fileSeen = false
  let upload = null

  try {
    await new Promise((resolve, reject) => {
      const fail = (message, status) => reject(Object.assign(new Error(message), { status }))
      let bb
      try {
        bb = busboy({ headers: req.headers, limits: { fileSize: MAX_UPLOAD_BYTES, files: 1 } })
      } catch (error) {
        return fail(error.message, 400)
      }

      bb.on('field', (name, val) => {
        if (name === 'path') requestedPath = val
      })

      bb.on('file', async (_fieldname, stream, info) => {
        fileSeen = true
        const { filename, mimeType } = info

        if (!ALLOWED_MIME_TYPES.has(mimeType)) {
          stream.resume() // дренируем поток, иначе busboy зависнет
          return fail(`Недопустимый тип файла: ${mimeType}`, 415)
        }

        const key = sanitizePath(requestedPath || filename)
        if (!key || !IMAGE_EXTENSION_RE.test(key)) {
          stream.resume()
          return fail('Недопустимый путь файла', 400)
        }

        const chunks = []
        try {
          for await (const chunk of stream) chunks.push(chunk)
        } catch {
          return fail('Загрузка прервана', 400)
        }

        // busboy молча обрезает файл по лимиту — без этой проверки в бакет уходил бы битый файл.
        if (stream.truncated) return fail('Файл превышает допустимый размер', 413)

        const body = Buffer.concat(chunks)
        if (!looksLikeImage(body)) return fail('Содержимое не является изображением', 415)

        try {
          await storage.put(bucket, key, body)
          upload = { path: key, size: body.length }
          resolve()
        } catch (err) {
          reject(err)
        }
      })

      // 'close' может прийти раньше, чем завершится async-обработчик файла,
      // поэтому ошибкой считаем только запрос вовсе без файла.
      bb.on('close', () => { if (!fileSeen) fail('Файл не передан', 400) })
      bb.on('error', reject)
      // Клиент оборвал соединение: pipe сам об этом не сообщает, и запрос висел бы вечно
      req.on('aborted', () => fail('Загрузка прервана', 400))
      req.pipe(bb)
    })

    res.json({ ...upload, url: storage.publicUrl(bucket, upload.path), bucket })
  } catch (err) {
    console.error('Upload error:', err)
    res.status(err.status || 500).json({ error: err.message })
  }
})

app.delete('/upload/:bucket', requireApiKeyOrAdmin, requireKnownBucket, async (req, res) => {
  if (!ensureAllowedOrigin(req, res)) return

  const { bucket } = req.params
  const { path: singlePath, paths } = req.body ?? {}

  try {
    const keys = (Array.isArray(paths) ? paths : [singlePath]).filter(Boolean).map(sanitizePath)
    if (keys.length === 0 || keys.includes(null) || keys.length > 1000) {
      return res.status(400).json({ error: 'Provide valid `path` or `paths`' })
    }

    await storage.remove(bucket, keys)
    res.json({ deleted: keys.length })
  } catch (err) {
    console.error('Delete error:', err)
    res.status(500).json({ error: err.message })
  }
})

app.get('/upload/:bucket/list', requireApiKeyOrAdmin, requireKnownBucket, async (req, res) => {
  const { bucket } = req.params
  const prefix = typeof req.query.prefix === 'string' ? req.query.prefix : ''
  const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 1000, 1), 1000)

  try {
    const files = await storage.list(bucket, prefix, limit)
    res.json(files)
  } catch (err) {
    console.error('List error:', err)
    res.status(500).json({ error: err.message })
  }
})

app.get('/upload/buckets', requireApiKeyOrAdmin, async (_req, res) => {
  res.json([
    { id: 'convent', name: 'convent', public: true },
    { id: 'gallery', name: 'gallery', public: true }
  ])
})

app.listen(PORT, () => {
  console.log(`🦊 FoxTaffy Upload API запущен на порту ${PORT}`)
})
