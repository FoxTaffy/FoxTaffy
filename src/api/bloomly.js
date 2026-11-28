// Публичный каталог мероприятий Bloomly. nginx проксирует его на этот же домен (только чтение).
const BASE = '/api/bloomly'

async function request(path) {
  const response = await fetch(`${BASE}${path}`, { headers: { Accept: 'application/json' } })
  const body = await response.json().catch(() => null)
  if (!response.ok || !body?.success) throw new Error(body?.error?.message || `Bloomly недоступен (${response.status})`)
  return body.data
}

export const bloomlyApi = {
  /** scope: upcoming | past */
  list({ scope = 'upcoming', q = '', page = 1, limit = 24 } = {}) {
    const params = new URLSearchParams({ scope, page, limit })
    if (q.trim()) params.set('q', q.trim())
    return request(`/events?${params}`)
  },

  get: async (slug) => (await request(`/events/${encodeURIComponent(slug)}`)).event
}
