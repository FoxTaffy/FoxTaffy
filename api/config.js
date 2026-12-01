// Настройки из окружения. В production без секретов сервер не запускается.
import path from 'node:path'

export const isProduction = process.env.NODE_ENV === 'production'

if (isProduction) {
  const missing = ['ADMIN_SESSION_SECRET', 'ALLOWED_ORIGIN', 'PGRST_JWT_SECRET']
    .filter(name => !process.env[name] || process.env[name] === '*')
  if (missing.length) {
    console.error(`Refusing to start: set ${missing.join(', ')} in production`)
    process.exit(1)
  }
}

export const PORT = process.env.PORT || 3002
// Файлы лежат на диске: <STORAGE_DIR>/<bucket>/<key>, публично их отдаёт nginx как /media/.
export const STORAGE_DIR = path.resolve(process.env.STORAGE_DIR || '../storage')
export const DIST_DIR = path.resolve(process.env.DIST_DIR || '../dist')
export const PGRST_URL = (process.env.PGRST_URL || 'http://localhost:3001').replace(/\/$/, '')
export const PGRST_JWT_SECRET = process.env.PGRST_JWT_SECRET || ''
export const API_KEY = process.env.UPLOAD_API_KEY || ''
export const ADMIN_SECRET_CODE = String(process.env.ADMIN_SECRET_CODE ?? '').trim()
// Секрет сессии обязателен и независим от PGRST_JWT_SECRET / admin-кода:
// переиспользование ключей позволило бы подделывать токены одного контура через другой.
export const ADMIN_SESSION_SECRET = process.env.ADMIN_SESSION_SECRET || ''
export const cookieSecure = process.env.ADMIN_COOKIE_SECURE
  ? process.env.ADMIN_COOKIE_SECURE === 'true'
  : isProduction

const ALLOWED_ORIGIN = process.env.ALLOWED_ORIGIN || '*'
const allowedOrigins = ALLOWED_ORIGIN.split(',').map(origin => origin.trim()).filter(Boolean)

export const isAllowedOrigin = (origin) => {
  if (!origin) return true
  if (!isProduction && /^https?:\/\/(localhost|127\.0\.0\.1)(?::\d+)?$/.test(origin)) return true
  return allowedOrigins.includes('*') || allowedOrigins.includes(origin)
}
