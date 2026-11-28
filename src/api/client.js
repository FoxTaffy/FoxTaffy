// Чтение — напрямую из PostgREST (роль anon, только SELECT).
// Запись — через upload-api, который проверяет админ-сессию.
import { adminApiRequest } from '@/utils/adminAuth.js'

const REST_URL = import.meta.env.VITE_REST_URL || '/rest/v1'

const queryString = (params) => {
  const search = new URLSearchParams()
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== '') search.set(key, String(value))
  }
  const query = search.toString()
  return query ? `?${query}` : ''
}

export async function select(table, params = {}) {
  const response = await fetch(`${REST_URL}/${table}${queryString(params)}`, { headers: { Accept: 'application/json' } })
  const data = await response.json().catch(() => null)
  if (!response.ok) throw new Error(data?.message || `Ошибка запроса ${table}: ${response.status}`)
  return data
}

export const selectOne = async (table, params) => (await select(table, { ...params, limit: 1 }))[0] || null

export const adminDb = (table, { method = 'GET', query = {}, body, prefer } = {}) =>
  adminApiRequest(`/admin/db/${table}${queryString(query)}`, {
    method,
    headers: { Accept: 'application/json', ...(prefer ? { Prefer: prefer } : {}) },
    ...(body !== undefined ? { body: JSON.stringify(body) } : {})
  })

export const insert = async (table, body) =>
  (await adminDb(table, { method: 'POST', query: { select: '*' }, prefer: 'return=representation', body }))?.[0] || null

export const update = async (table, id, body) =>
  (await adminDb(table, { method: 'PATCH', query: { id: `eq.${id}`, select: '*' }, prefer: 'return=representation', body }))?.[0] || null

export const remove = (table, query) => adminDb(table, { method: 'DELETE', query })

/** Фильтр `in.(...)` только из UUID, чтобы в него нельзя было дописать свои условия. */
export const idList = (ids) => {
  const list = [...new Set(ids)]
  if (!list.length || !list.every(id => /^[0-9a-f-]{36}$/i.test(String(id)))) {
    throw new Error('Некорректный список идентификаторов')
  }
  return `in.(${list.join(',')})`
}
