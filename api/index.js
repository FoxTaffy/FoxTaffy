// ================================================
// FOXTAFFY.GAY — Upload + Admin API
// Безопасная загрузка файлов и серверная админ-аутентификация
// ================================================

import express from 'express'
import cors from 'cors'
import { registerAdminDb } from './adminDb.js'
import { DIST_DIR, isAllowedOrigin, isProduction, PGRST_URL, PORT, STORAGE_DIR } from './config.js'
import { registerSeo } from './seo.js'
import { registerSession } from './session.js'
import { registerUploads } from './uploads.js'

const app = express()
app.set('trust proxy', 1)

const setSecurityHeaders = (_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff')
  res.setHeader('X-Frame-Options', 'DENY')
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin')
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()')
  next()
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

// В проде /media/ отдаёт nginx; это нужно для локальной разработки без него.
if (!isProduction) app.use('/media', express.static(STORAGE_DIR))

registerSeo(app, { pgrstUrl: PGRST_URL, distDir: DIST_DIR })
registerSession(app)
registerAdminDb(app)
registerUploads(app)

app.listen(PORT, () => {
  console.log(`🦊 FoxTaffy Upload API запущен на порту ${PORT}`)
})
