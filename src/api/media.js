// Загрузка файлов через upload-api: оптимизация, миниатюры и структура папок.
// Папки events/… попадают в бакет convent, остальное — в gallery.

import { encodeImage, toFile } from '../utils/imageEncode.js'
import { reportUnauthorized } from '../utils/adminAuth.js'
import { uploadBatch } from '../utils/uploadBatch.js'

const DEFAULT_BUCKET = 'convent'

// Публичный адрес файлов (nginx)
const MEDIA_URL = import.meta.env.VITE_MEDIA_URL || '/media'

// Upload API endpoint
const UPLOAD_API_URL = import.meta.env.VITE_UPLOAD_API_URL || '/upload'

/**
 * Заголовки для обращения к Upload API
 */
const apiFetchOptions = (options = {}) => ({
  credentials: 'include',
  ...options,
  headers: {
    ...(options.headers || {})
  }
})

// ============================================
// ОПРЕДЕЛЕНИЕ БАКЕТА И СТРУКТУРЫ ПАПОК
// ============================================
const getBucketName = (folder) => {
  // Все мероприятия хранятся в бакете convent
  if (folder.startsWith('events/')) {
    return 'convent'
  }
  // Для остального контента - gallery
  return 'gallery'
}

/**
 * Санитизация имени для использования в качестве имени папки
 * @param {string} name - Имя для санитизации
 * @returns {string} Безопасное имя папки
 */
const sanitizeFolderName = (name) => {
  if (!name) return ''

  return name
    // Убираем спецсимволы, оставляем буквы, цифры, пробелы и дефисы
    .replace(/[^\w\s-]/g, '')
    // Заменяем пробелы на дефисы
    .replace(/\s+/g, '-')
    // Убираем множественные дефисы
    .replace(/-+/g, '-')
    // Убираем дефисы в начале и конце
    .replace(/^-+|-+$/g, '')
    // Ограничиваем длину до 50 символов
    .substring(0, 50)
}

/**
 * Генерация структуры папок для мероприятия
 * @param {string|number|Object} eventIdentifier - Может быть: photos_folder из БД, slug, name, или старый eventId для обратной совместимости
 * @param {string} type - Тип файла: 'original', 'thumbnails', 'purchases', 'avatar', 'banner'
 * @returns {string} Путь к папке
 */
const getEventFolderPath = (eventIdentifier, type = 'original') => {
  if (!eventIdentifier) {
    // Для файлов без привязки к мероприятию (временные)
    return `events/temp/${type}`
  }

  let folderName = ''

  // Если передан объект события с photos_folder - используем его
  if (typeof eventIdentifier === 'object' && eventIdentifier.photos_folder) {
    folderName = eventIdentifier.photos_folder
  }
  // Если передан объект события со slug - используем slug
  else if (typeof eventIdentifier === 'object' && eventIdentifier.slug) {
    folderName = sanitizeFolderName(eventIdentifier.slug)
  }
  // Если передан объект события с name - используем name
  else if (typeof eventIdentifier === 'object' && eventIdentifier.name) {
    folderName = sanitizeFolderName(eventIdentifier.name)
  }
  // Если передана строка - используем её напрямую (предполагаем что это уже photos_folder или slug)
  else if (typeof eventIdentifier === 'string') {
    // Если это уже путь events/... - извлекаем имя папки
    if (eventIdentifier.startsWith('events/')) {
      const parts = eventIdentifier.split('/')
      folderName = parts[1] || eventIdentifier
    } else {
      folderName = eventIdentifier
    }
  }
  // Иначе это число (старый eventId) - используем для обратной совместимости
  else {
    folderName = String(eventIdentifier)
  }

  // Структура: events/{folder-name}/original/ или events/{folder-name}/thumbnails/ или events/{folder-name}/purchases/
  return `events/${folderName}/${type}`
}

// ============================================
// УТИЛИТЫ ДЛЯ РАБОТЫ С ИЗОБРАЖЕНИЯМИ
// ============================================

const THUMBNAIL = { side: 300, quality: 0.7 }
const KEEP_AS_IS_BELOW = 300 * 1024
const COMPRESS_ABOVE = 2 * 1024 * 1024
const MAX_UPLOAD_SIZE = 10 * 1024 * 1024

/** Сжимает крупные картинки. GIF и мелкие файлы отдаёт как есть. */
const optimizeImage = async (file, quality = 0.8) => {
  if (file.type === 'image/gif' || file.size < KEEP_AS_IS_BELOW) return file
  const heavy = file.size > COMPRESS_ABOVE
  const blob = await encodeImage(file, { side: heavy ? 1600 : 2000, quality: heavy ? Math.min(quality, 0.75) : quality })
  // Если перекодирование увеличило размер, оставляем оригинал
  return blob.size < file.size ? toFile(blob, file.name) : file
}

// ============================================
// МЕТОДЫ ХРАНИЛИЩА
// ============================================
export const mediaApi = {

  /**
   * Загрузка файла в хранилище
   * @param {File|Blob} file - Файл для загрузки
   * @param {string} folder - Папка в bucket
   * @param {Function} onProgress - Callback для прогресса
   * @returns {Promise<Object>} Результат загрузки
   */
  async uploadFile(file, folder = 'arts', onProgress = null) {
    try {
      const bucketName = getBucketName(folder)

      // Генерируем уникальное имя файла
      const fileExtension = file.name ? file.name.split('.').pop().toLowerCase() : 'jpg'
      const timestamp = Date.now()
      const randomString = Math.random().toString(36).substring(2, 15)
      const fileName = `${folder}/${timestamp}_${randomString}.${fileExtension}`


      if (file.size > MAX_UPLOAD_SIZE) {
        throw new Error(`Файл слишком большой. Максимальный размер: ${Math.round(MAX_UPLOAD_SIZE / 1024 / 1024)}MB`)
      }

      // Симуляция прогресса
      if (onProgress) onProgress(10)

      // Загружаем через Upload API
      // ВАЖНО: path должен идти ПЕРЕД file, чтобы busboy прочитал путь
      // до начала обработки файлового потока
      const formData = new FormData()
      formData.append('path', fileName)
      formData.append('file', file, file.name || 'upload.jpg')

      const uploadResponse = await fetch(`${UPLOAD_API_URL}/${bucketName}`, {
        method: 'POST',
        ...apiFetchOptions(),
        body: formData
      })

      if (uploadResponse.status === 401) reportUnauthorized()
      if (!uploadResponse.ok) {
        const errData = await uploadResponse.json().catch(() => ({}))
        throw new Error(`Ошибка загрузки: ${errData.error || uploadResponse.statusText}`)
      }

      if (onProgress) onProgress(90)

      const uploadData = await uploadResponse.json()
      // API возвращает готовый публичный URL 
      const publicUrl = uploadData.url || `${MEDIA_URL}/${bucketName}/${fileName}`

      if (onProgress) onProgress(100)


      return {
        url: publicUrl,
        fileName: fileName,
        size: file.size,
        type: file.type || 'image/jpeg',
        path: uploadData.path || fileName,
        bucket: bucketName
      }

    } catch (error) {
      console.error('❌ Ошибка загрузки в хранилище:', error)
      throw error
    }
  },

  /**
   * Загрузка изображения с автоматическим созданием миниатюры
   * @param {File} file - Файл изображения
   * @param {string|Object} folder - Базовая папка (например 'events/AnyFurryFestVI') или объект события
   * @param {Function} onProgress - Callback прогресса
   * @returns {Promise<Object>} Объект с URL оригинала и миниатюры
   */
  async uploadImageWithThumbnail(file, folder = 'arts', onProgress = null) {
    try {

      // Определяем идентификатор события из folder
      let eventIdentifier = null

      if (typeof folder === 'object') {
        // Если передан объект события
        eventIdentifier = folder
      } else if (typeof folder === 'string' && folder.startsWith('events/')) {
        // Если это путь к событию - извлекаем имя папки
        const parts = folder.split('/')
        if (parts[1] && parts[1] !== 'temp') {
          eventIdentifier = parts[1]
        }
      }

      // Определяем пути для оригинала и миниатюры
      const originalFolder = eventIdentifier ? getEventFolderPath(eventIdentifier, 'original') : folder
      const thumbnailFolder = eventIdentifier ? getEventFolderPath(eventIdentifier, 'thumbnails') : `${folder}/thumbnails`

      // Обновляем прогресс
      if (onProgress) onProgress(5)

      const originalFile = await optimizeImage(file, 0.85)
      if (onProgress) onProgress(20)

      const thumbnailBlob = await encodeImage(file, THUMBNAIL)
      if (onProgress) onProgress(40)

      // 3. Загружаем оригинал
      const originalResult = await this.uploadFile(originalFile, originalFolder, (progress) => {
        if (onProgress) onProgress(40 + (progress * 0.3)) // 40-70%
      })

      // 4. Загружаем миниатюру. Без неё оригинал никуда не запишут, поэтому при сбое удаляем и его
      let thumbnailResult
      try {
        const thumbnailFile = toFile(thumbnailBlob, `thumb_${file.name}`)
        thumbnailResult = await this.uploadFile(thumbnailFile, thumbnailFolder, (progress) => {
          if (onProgress) onProgress(70 + (progress * 0.3)) // 70-100%
        })
      } catch (error) {
        await this.deleteFile(originalResult.path, originalResult.bucket).catch(() => {})
        throw error
      }


      return {
        original: {
          url: originalResult.url,
          path: originalResult.path,
          fileName: originalResult.fileName,
          size: originalResult.size,
          type: originalResult.type,
          bucket: originalResult.bucket
        },
        thumbnail: {
          url: thumbnailResult.url,
          path: thumbnailResult.path,
          fileName: thumbnailResult.fileName,
          size: thumbnailResult.size,
          type: thumbnailResult.type,
          bucket: thumbnailResult.bucket
        }
      }

    } catch (error) {
      console.error('❌ Ошибка загрузки изображения с миниатюрой:', error)
      throw error
    }
  },

  /**
   * Загрузка нескольких фотографий для мероприятия
   * @param {Array<File>} files - Массив файлов
   * @param {string|number|Object} eventIdentifier - ID/slug/name мероприятия или объект события
   * @param {Function} onProgress - Callback прогресса для каждого файла
   * @returns {Promise<{results: Array, failed: Array}>} Загруженные фото и неудачи
   */
  async uploadEventPhotos(files, eventIdentifier, onProgress = null) {
    const totalFiles = files.length

    return uploadBatch(files, async (file, i) => {
      const result = await this.uploadImageWithThumbnail(
        file,
        eventIdentifier,
        (progress) => {
          if (onProgress) {
            // Общий прогресс: (завершенные файлы + прогресс текущего) / всего файлов
            const totalProgress = ((i + (progress / 100)) / totalFiles) * 100
            onProgress(Math.round(totalProgress), i + 1, totalFiles)
          }
        }
      )

      return {
        image_url: result.original.url,
        thumbnail_url: result.thumbnail.url,
        file_path: result.original.path,
        thumbnail_path: result.thumbnail.path,
        file_size: result.original.size,
        file_name: file.name
      }
    })
  },

  /**
   * Загрузка фотографии покупки
   * @param {File} file - Файл изображения
   * @param {string|number|Object} eventIdentifier - ID/slug/name мероприятия или объект события
   * @param {string} purchaseId - ID покупки (опционально)
   * @returns {Promise<Object>} URL загруженного файла
   */
  async uploadPurchasePhoto(file, eventIdentifier, purchaseId = null) {
    try {

      // Проверяем, что у нас есть идентификатор события
      if (!eventIdentifier) {
        throw new Error('Не указан идентификатор мероприятия')
      }

      // Генерируем имя файла
      const timestamp = Date.now()
      const randomStr = Math.random().toString(36).substring(2, 8)
      const fileName = purchaseId
        ? `purchase_${purchaseId}_${timestamp}_${randomStr}.jpg`
        : `purchase_${timestamp}_${randomStr}.jpg`

      // Путь к папке покупок
      const purchasesFolder = getEventFolderPath(eventIdentifier, 'purchases')

      // Оптимизируем изображение
      const optimizedImage = await optimizeImage(file, 0.75)
      const optimizedFile = toFile(optimizedImage, fileName)

      // Загружаем файл
      const result = await this.uploadFile(optimizedFile, purchasesFolder)

      return {
        url: result.url,
        path: result.path,
        fileName: result.fileName
      }

    } catch (error) {
      console.error('❌ Ошибка загрузки фото покупки:', error)
      throw error
    }
  },

  /**
   * Удаление файла из хранилища
   * @param {string} filePath - Путь к файлу
   * @param {string} bucketName - Имя bucket
   * @returns {Promise<boolean>} Успешность удаления
   */
  async deleteFile(filePath, bucketName = DEFAULT_BUCKET) {
    try {

      const response = await fetch(`${UPLOAD_API_URL}/${bucketName}`, {
        method: 'DELETE',
        ...apiFetchOptions({ headers: { 'Content-Type': 'application/json' } }),
        body: JSON.stringify({ path: filePath })
      })

      if (response.status === 401) reportUnauthorized()
      if (!response.ok) {
        const errData = await response.json().catch(() => ({}))
        throw new Error(`Ошибка удаления: ${errData.error || response.statusText}`)
      }

      return true

    } catch (error) {
      console.error('❌ Ошибка удаления из хранилища:', error)
      throw error
    }
  },

  /**
   * Удаление всех файлов мероприятия
   * @param {string|number|Object} eventIdentifier - ID/slug/name мероприятия или объект события
   * @returns {Promise<boolean>} Успешность удаления
   */
  async deleteEventFiles(eventIdentifier) {
    try {

      const bucketName = 'convent'

      // Получаем имя папки из идентификатора
      let folderName = ''
      if (typeof eventIdentifier === 'object' && eventIdentifier.photos_folder) {
        // Используем photos_folder из БД
        folderName = eventIdentifier.photos_folder.replace('events/', '')
      } else if (typeof eventIdentifier === 'object' && eventIdentifier.slug) {
        folderName = sanitizeFolderName(eventIdentifier.slug)
      } else if (typeof eventIdentifier === 'object' && eventIdentifier.name) {
        folderName = sanitizeFolderName(eventIdentifier.name)
      } else if (typeof eventIdentifier === 'string') {
        folderName = eventIdentifier.startsWith('events/')
          ? eventIdentifier.split('/')[1]
          : eventIdentifier
      } else {
        folderName = String(eventIdentifier)
      }

      const eventFolder = `events/${folderName}`

      // Получаем список всех файлов в папке мероприятия
      const listResponse = await fetch(
        `${UPLOAD_API_URL}/${bucketName}/list?prefix=${encodeURIComponent(eventFolder + '/')}&limit=1000`,
        apiFetchOptions()
      )

      if (!listResponse.ok) {
        console.error('❌ Ошибка получения списка файлов')
        return false
      }

      const files = await listResponse.json()

      if (!files || files.length === 0) {
        return true
      }

      // Формируем пути для удаления
      const filePaths = files.map(file => `${eventFolder}/${file.name}`)

      // Удаляем все файлы
      const deleteResponse = await fetch(`${UPLOAD_API_URL}/${bucketName}`, {
        method: 'DELETE',
        ...apiFetchOptions({ headers: { 'Content-Type': 'application/json' } }),
        body: JSON.stringify({ paths: filePaths })
      })

      if (!deleteResponse.ok) {
        console.error('❌ Ошибка удаления файлов')
        return false
      }

      return true

    } catch (error) {
      console.error('❌ Ошибка удаления файлов мероприятия:', error)
      return false
    }
  }
}

// ============================================
// ДЕФОЛТНЫЙ ЭКСПОРТ
// ============================================
export default mediaApi
export { sanitizeFolderName, getEventFolderPath }
