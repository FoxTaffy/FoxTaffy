// Перевод события Bloomly в поля формы мероприятия сайта
const SITE_TYPES = ['convention', 'market', 'festival', 'meetup', 'party', 'workshop']
const TYPE_ALIASES = { fursuit_walk: 'meetup' }

export const bloomlyType = (type) => TYPE_ALIASES[type] || (SITE_TYPES.includes(type) ? type : 'other')

export const bloomlyDay = (value) => String(value || '').slice(0, 10)

export function countryName(code) {
  if (!code) return ''
  try {
    return new Intl.DisplayNames(['ru'], { type: 'region' }).of(code) || code
  } catch {
    return code
  }
}

/** Адрес баннера на нашем домене или '' — чужие адреса не проксируются. */
export function bannerProxyUrl(url) {
  const name = /\/s3\/bloomly\/banners\/([A-Za-z0-9_-]+\.[a-z0-9]+)$/.exec(url || '')?.[1]
  return name ? `/api/bloomly/banners/${name}` : ''
}

export function bloomlyToForm(event) {
  const ru = event.translations?.ru || {}
  const start = bloomlyDay(event.starts_on)
  const end = bloomlyDay(event.ends_on)
  return {
    name: String(event.title || '').slice(0, 120),
    slug: /^[a-z0-9-]{1,60}$/.test(event.slug || '') ? event.slug : '',
    description: ru.description || ru.short_description || event.description || event.short_description || '',
    event_type: bloomlyType(event.event_type),
    event_date: start,
    event_end_date: end > start ? end : '',
    city: event.city || '',
    country: countryName(event.country_code),
    location: [event.location_name, event.address].filter(Boolean).join(', ').slice(0, 200),
    official_website: event.website_url || event.registration_url || ''
  }
}

const key = (name, date) => `${String(name || '').trim().toLowerCase()}|${bloomlyDay(date)}`

/** Уже заведено на сайте: то же название и дата начала. */
export function addedKeys(events) {
  const keys = new Set(events.map(event => key(event.name, event.event_date)))
  return (item) => keys.has(key(item.title, item.starts_on))
}
