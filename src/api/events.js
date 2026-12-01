import { select, adminDb, insert, update, remove, idList } from './client.js'
import { isReservedFolder, isUpcoming, safeHttpUrl, slugify } from '../utils/eventUtils.js'

// cons_public скрывает неопубликованные обзоры в самой базе. Админка читает таблицу через прокси.
const read = (table, params, admin) => {
  if (admin) return adminDb(table, { query: params })
  return select(table === 'cons' ? 'cons_public' : table, params)
}
const readOne = async (table, params, admin) => (await read(table, { ...params, limit: 1 }, admin))[0] || null

const SORT = {
  date_desc: 'event_date.desc',
  date_asc: 'event_date.asc',
  name_asc: 'name.asc',
  name_desc: 'name.desc',
  rating_desc: 'my_rating.desc',
  rating_asc: 'my_rating.asc',
  spent_desc: 'total_spent.desc',
  spent_asc: 'total_spent.asc',
  created_desc: 'created_at.desc'
}

const NUMERIC_FIELDS = ['attendees_count', 'expected_visitors']
const TRIMMED_FIELDS = [
  'name', 'slug', 'subtitle', 'description', 'location',
  'city', 'country', 'official_website', 'meta_image', 'meta_title'
]
const DATE_FIELDS = ['event_date', 'event_end_date', 'announced_date']

// Дата по местному времени: toISOString() ночью по Москве отдавал вчерашний день
const today = () => {
  const now = new Date()
  const pad = (n) => String(n).padStart(2, '0')
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`
}

function cleanEvent(data) {
  const event = { ...data }
  for (const key of ['id', 'created_at', 'updated_at', 'photos_count', 'con_photos', 'con_purchases', 'con_links', 'con_features', 'purchase_items']) {
    delete event[key]
  }

  for (const field of NUMERIC_FIELDS) {
    if (event[field] !== null && event[field] !== undefined) {
      const number = Number(event[field])
      event[field] = Number.isNaN(number) ? null : number
    }
  }
  for (const field of TRIMMED_FIELDS) {
    if (typeof event[field] === 'string') event[field] = event[field].trim() || null
  }
  for (const field of DATE_FIELDS) {
    if (!event[field]) event[field] = null
    else if (Number.isNaN(new Date(event[field]).getTime())) throw new Error(`Неверный формат даты в поле ${field}`)
  }

  if (!event.name || event.name.length < 3) throw new Error('Название мероприятия обязательно и должно содержать минимум 3 символа')
  if (!event.event_date) throw new Error('Дата мероприятия обязательна')
  if (!event.location) throw new Error('Укажите площадку мероприятия')
  if (event.official_website && !safeHttpUrl(event.official_website)) throw new Error('Сайт должен быть ссылкой вида https://…')

  event.slug ||= slugify(event.name, 50) || `event-${Date.now()}`
  return event
}

const autoMetaTitle = (event) => (event.subtitle ? `${event.name} - ${event.subtitle}` : event.name)

const freeSlug = async (slug, ownId = null) => {
  const taken = await readOne('cons', { select: 'id', slug: `eq.${slug}` }, true)
  return taken && taken.id !== ownId ? `${slug}-${Date.now()}` : slug
}

// Старые загрузки клали миниатюры в тот же список, что и оригиналы
const isThumbnail = (url) => url.includes('thumb_') || url.includes('/thumbnails/')

const originalsOnly = (photos) => photos.filter(photo => !isThumbnail(photo.image_url))

export const eventsApi = {
  async getEvents({ status = 'all', event_type, attendance_status, city, search, limit = 20, offset = 0, sort = 'date_desc', admin = false } = {}) {
    const params = {
      select: '*,con_photos(count),con_features(id,title,icon_class,feature_type)',
      event_type: event_type && `eq.${event_type}`,
      attendance_status: attendance_status && `cs.{${attendance_status}}`,
      city: city && `eq.${city}`,
      order: `${SORT[sort] || SORT.date_desc}.nullslast`,
      limit: limit || undefined,
      offset: offset || undefined
    }
    // Решает последний день события: идущее многодневное ещё предстоящее
    const lastDay = (op) => `(or(event_end_date.${op}.${today()},and(event_end_date.is.null,event_date.${op}.${today()})))`
    if (status === 'upcoming') params.and = lastDay('gte')
    if (status === 'completed') params.and = lastDay('lt')

    // Запятые и скобки — синтаксис фильтра PostgREST: без вырезания можно дописать свои условия в or=
    const term = String(search || '').replace(/[,()*%\\]/g, ' ').trim()
    if (term) params.or = `(${['name', 'subtitle', 'description', 'location'].map(column => `${column}.ilike.*${term}*`).join(',')})`

    const events = await read('cons', params, admin)
    return events.map(({ con_photos, ...event }) => ({ ...event, photos_count: con_photos?.[0]?.count || 0 }))
  },

  getEventById: (id, { admin = false } = {}) => readOne('cons', { select: '*', id: `eq.${id}` }, admin),
  getEventBySlug: (slug, { admin = false } = {}) => readOne('cons', { select: '*', slug: `eq.${slug}` }, admin),

  async getEventsStats() {
    const events = await read('cons', { select: 'event_date,event_end_date,my_rating,total_spent,attendees_count' })
    const rated = events.filter(event => event.my_rating)
    const sum = (list, field) => list.reduce((total, event) => total + (Number(event[field]) || 0), 0)
    const upcoming = events.filter(isUpcoming).length
    return {
      total: events.length,
      upcoming,
      completed: events.length - upcoming,
      totalSpent: sum(events, 'total_spent'),
      averageRating: rated.length ? sum(rated, 'my_rating') / rated.length : 0,
      totalAttendees: sum(events, 'attendees_count')
    }
  },

  async createEvent(data) {
    const event = cleanEvent(data)
    event.slug = await freeSlug(event.slug)
    event.meta_title ||= autoMetaTitle(event)
    const created = await insert('cons', event)
    if (!created) throw new Error('Мероприятие не было создано')
    return created
  },

  async updateEvent(id, data) {
    const event = cleanEvent(data)
    event.slug = await freeSlug(event.slug, id)
    // Заголовок, заданный вручную, не трогаем; автоматический следует за названием
    if (!event.meta_title) {
      const current = await this.getEventById(id, { admin: true })
      if (current && (!current.meta_title || current.meta_title === autoMetaTitle(current))) event.meta_title = autoMetaTitle(event)
      else delete event.meta_title
    }
    const saved = await update('cons', id, event)
    if (!saved) throw new Error('Мероприятие не было обновлено')
    return saved
  },

  async deleteEvent(id) {
    const event = await this.getEventById(id, { admin: true })
    // Сначала запись: если она не удалится, файлы должны остаться на месте.
    // Связанные строки удаляются каскадом
    await remove('cons', { id: `eq.${id}` })
    if (!event) return true

    const folder = event.photos_folder || event.slug
    try {
      // Папкой могут пользоваться несколько мероприятий (старые записи) или общие загрузки
      if (folder && !isReservedFolder(folder) && !(await readOne('cons', { select: 'id', photos_folder: `eq.${folder}` }, true))) {
        const { mediaApi } = await import('./media.js')
        await mediaApi.deleteEventFiles({ ...event, photos_folder: folder })
      }
    } catch (error) {
      console.error('Файлы мероприятия не удалены:', error)
    }
    return true
  },

  async getEventLinks(eventId) {
    if (!eventId) return []
    return select('con_links', { select: '*', con_id: `eq.${eventId}`, is_active: 'is.true', order: 'display_order.asc' })
  },

  async getEventPhotos(eventId) {
    if (!eventId) return []
    return originalsOnly(await select('con_photos', { select: '*', con_id: `eq.${eventId}`, order: 'display_order.asc' }))
  },

  async getPhotosForEvents(eventIds, limit = 5) {
    if (!eventIds?.length) return []
    return originalsOnly(await select('con_photos', {
      select: 'id,con_id,image_url,thumbnail_url,caption',
      con_id: `in.(${eventIds.join(',')})`,
      order: 'display_order.asc',
      limit: limit * eventIds.length
    }))
  },

  async getEventPurchases(eventId, { admin = false } = {}) {
    return read('con_purchases', { select: '*', con_id: `eq.${eventId}`, order: 'purchased_at.asc' }, admin)
  },

  /**
   * Заменяет список покупок. Новые строки пишутся до удаления старых:
   * если вставка не прошла (например, база отклонила цену), прежние покупки остаются.
   */
  async saveEventPurchases(eventId, purchases = []) {
    const old = await adminDb('con_purchases', { query: { select: 'id', con_id: `eq.${eventId}` } })
    const now = new Date().toISOString()
    const rows = purchases
      .filter(item => item.name?.trim())
      .map(item => ({
        con_id: eventId,
        item_name: item.name.trim(),
        price: Number(item.price) || 0,
        image_url: item.image || null,
        purchased_at: item.purchasedAt || now
      }))
    const added = rows.length
      ? await adminDb('con_purchases', { method: 'POST', query: { select: 'id' }, prefer: 'return=representation', body: rows })
      : []
    try {
      if (old?.length) await remove('con_purchases', { id: idList(old.map(row => row.id)) })
    } catch (error) {
      // Старые не удалились: убираем только что добавленные, иначе список задвоится
      if (added?.length) await remove('con_purchases', { id: idList(added.map(row => row.id)) }).catch(() => {})
      throw error
    }
    return true
  },

  /** Дописывает фотографии в конец списка мероприятия. */
  async saveEventPhotos(eventId, photos = []) {
    if (!photos.length) return true
    const [last] = await adminDb('con_photos', {
      query: { select: 'display_order', con_id: `eq.${eventId}`, order: 'display_order.desc', limit: 1 }
    })
    const start = last ? last.display_order + 1 : 0

    // PostgREST требует одинаковый набор ключей во всех строках пакета
    const rows = photos
      .map(photo => (typeof photo === 'string' ? { image_url: photo } : photo))
      .filter(photo => photo.image_url?.trim())
      .map((photo, index) => ({
        con_id: eventId,
        image_url: photo.image_url,
        thumbnail_url: photo.thumbnail_url || photo.image_url,
        file_path: photo.file_path || null,
        thumbnail_path: photo.thumbnail_path || null,
        file_size: photo.file_size || null,
        file_name: photo.file_name || null,
        caption: photo.caption || null,
        is_featured: !!photo.is_featured,
        display_order: start + index
      }))
    if (rows.length) await adminDb('con_photos', { method: 'POST', body: rows })
    return true
  },

  async deleteEventPhoto(photoId) {
    const [photo] = await adminDb('con_photos', { query: { select: '*', id: `eq.${photoId}`, limit: 1 } })
    if (!photo) throw new Error('Фотография не найдена')
    await remove('con_photos', { id: `eq.${photoId}` })

    const paths = [photo.file_path, photo.thumbnail_path].filter(Boolean)
    if (paths.length) {
      try {
        const { mediaApi } = await import('./media.js')
        for (const path of paths) await mediaApi.deleteFile(path, 'convent')
      } catch (error) {
        // Запись из БД уже удалена — файл останется лишним, это не ошибка для пользователя
        console.warn('Не удалось удалить файлы фотографии:', error)
      }
    }
    return photo
  }
}
