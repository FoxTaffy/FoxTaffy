// Файлы в storage/: загрузка, удаление, список.
import busboy from 'busboy'
import { mkdir, readdir, rm, stat, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { STORAGE_DIR } from './config.js'
import { ensureAllowedOrigin, requireApiKeyOrAdmin } from './session.js'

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

export function registerUploads(app) {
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
}
