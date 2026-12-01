// Загрузка файлов через upload-api: сжатие, миниатюры и структура папок.
// Папки events/… лежат в бакете convent, остальное — в gallery.
import { encodeImage, toFile } from '../utils/imageEncode.js'
import { reportUnauthorized } from '../utils/adminAuth.js'
import { uploadBatch } from '../utils/uploadBatch.js'
import { bucketFor, uploadFolders } from '../utils/uploadFolders.js'

const API_URL = import.meta.env?.VITE_UPLOAD_API_URL || '/upload'

const THUMBNAIL = { side: 300, quality: 0.7 }
// Средняя копия фото мероприятия: её показывает крупная плитка на странице вместо оригинала
const MEDIUM = { side: 1600, quality: 0.8 }
const MEDIUM_ABOVE = 500 * 1024
const KEEP_AS_IS_BELOW = 300 * 1024
const COMPRESS_ABOVE = 2 * 1024 * 1024
const MAX_UPLOAD_SIZE = 10 * 1024 * 1024
const LIST_LIMIT = 1000

/** Запрос к upload-api: cookie админа, разбор ошибки, сигнал об истёкшей сессии. */
async function request(path, options, failure) {
  const response = await fetch(`${API_URL}/${path}`, { credentials: 'include', ...options })
  if (response.status === 401) reportUnauthorized()
  const data = await response.json().catch(() => null)
  if (!response.ok) throw new Error(`${failure}: ${data?.error || response.statusText}`)
  return data
}

const remove = (bucket, body) => request(
  bucket,
  { method: 'DELETE', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) },
  'Ошибка удаления'
)

/** Сжимает крупные картинки. GIF и мелкие файлы отдаёт как есть. */
async function optimizeImage(file) {
  if (file.type === 'image/gif' || file.size < KEEP_AS_IS_BELOW) return file
  const heavy = file.size > COMPRESS_ABOVE
  const blob = await encodeImage(file, { side: heavy ? 1600 : 2000, quality: heavy ? 0.75 : 0.85 })
  // Если перекодирование увеличило размер, оставляем оригинал
  return blob.size < file.size ? toFile(blob, file.name) : file
}

export const mediaApi = {
  /** Загружает один файл. Возвращает { url, path, size, bucket }. */
  async uploadFile(file, folder = 'arts', onProgress = null) {
    if (file.size > MAX_UPLOAD_SIZE) {
      throw new Error(`Файл слишком большой. Максимальный размер: ${Math.round(MAX_UPLOAD_SIZE / 1024 / 1024)}MB`)
    }
    const bucket = bucketFor(folder)
    const extension = file.name ? file.name.split('.').pop().toLowerCase() : 'jpg'
    const path = `${folder}/${Date.now()}_${Math.random().toString(36).slice(2, 13)}.${extension}`

    // path должен идти перед file: сервер читает его до начала файлового потока
    const body = new FormData()
    body.append('path', path)
    body.append('file', file, file.name || 'upload.jpg')

    onProgress?.(10)
    const saved = await request(bucket, { method: 'POST', body }, 'Ошибка загрузки')
    onProgress?.(100)
    return { url: saved.url, path: saved.path, size: file.size, bucket }
  },

  /**
   * Оригинал и миниатюра (а с medium: true — ещё и средняя копия крупного фото).
   * Без миниатюры оригинал никуда не запишут, поэтому при её сбое он удаляется.
   */
  async uploadImageWithThumbnail(file, folder = 'arts', onProgress = null, { medium = false } = {}) {
    const folders = uploadFolders(folder)
    const original = await optimizeImage(file)
    const thumbnailFile = toFile(await encodeImage(file, THUMBNAIL), `thumb_${file.name}`)
    onProgress?.(30)

    const savedOriginal = await this.uploadFile(original, folders.original)
    onProgress?.(65)

    let savedThumbnail
    try {
      savedThumbnail = await this.uploadFile(thumbnailFile, folders.thumbnail)
    } catch (error) {
      await this.deleteFile(savedOriginal.path, savedOriginal.bucket).catch(() => {})
      throw error
    }
    onProgress?.(85)

    let savedMedium = null
    if (medium && file.type !== 'image/gif' && original.size > MEDIUM_ABOVE) {
      // Без средней копии страница просто покажет оригинал, поэтому сбой не прерывает загрузку
      savedMedium = await encodeImage(file, MEDIUM)
        .then(blob => (blob.size < original.size ? this.uploadFile(toFile(blob, `medium_${file.name}`), folders.medium) : null))
        .catch(error => {
          console.warn('Средняя копия не создана:', error)
          return null
        })
    }
    onProgress?.(100)

    return { original: savedOriginal, thumbnail: savedThumbnail, medium: savedMedium }
  },

  /** Пачка фото мероприятия: { results: строки для con_photos, failed: [{ name, message }] }. */
  uploadEventPhotos(files, folder, onProgress = null) {
    return uploadBatch(files, async (file, index) => {
      const saved = await this.uploadImageWithThumbnail(file, folder, progress => {
        onProgress?.(Math.round(((index + progress / 100) / files.length) * 100), index + 1, files.length)
      }, { medium: true })

      return {
        image_url: saved.original.url,
        thumbnail_url: saved.thumbnail.url,
        medium_url: saved.medium?.url || null,
        file_path: saved.original.path,
        thumbnail_path: saved.thumbnail.path,
        medium_path: saved.medium?.path || null,
        file_size: saved.original.size,
        file_name: file.name
      }
    })
  },

  async deleteFile(path, bucket = 'convent') {
    await remove(bucket, { path })
    return true
  },

  /** Удаляет всю папку events/<name> из бакета convent. */
  async deleteEventFiles(name) {
    const folder = `events/${name}`
    const files = await request(
      `convent/list?prefix=${encodeURIComponent(`${folder}/`)}&limit=${LIST_LIMIT}`, {}, 'Ошибка получения списка файлов'
    )
    if (files.length) await remove('convent', { paths: files.map(file => `${folder}/${file.name}`) })
  }
}
