import { select, selectOne, adminDb, insert, update, remove, idList } from './client.js'
import { filterArts, needsClientFilter } from '../utils/galleryFilter.js'
import { withDefaultCharacter } from '../utils/defaultCharacter.js'

const ART_SORT = {
  // id вторым ключом: без него страницы с одинаковыми значениями пересекались
  newest: 'upload_date.desc,id.asc',
  oldest: 'upload_date.asc,id.asc',
  alphabetical: 'title.asc,id.asc',
  'alphabetical-desc': 'title.desc,id.asc',
  artist: 'upload_date.desc,id.asc'
}

const DEFAULT_PERSON = 'Fox Taffy'

const BULK_SIZE = 100
const chunks = (ids) => Array.from({ length: Math.ceil(ids.length / BULK_SIZE) }, (_, i) => ids.slice(i * BULK_SIZE, (i + 1) * BULK_SIZE))

const quoted = (value) => `"${String(value).replace(/["\\]/g, '\\$&')}"`

const toArt = (art) => {
  const artist = art.art_collaborators?.[0]?.persons
  const tags = (art.art_tags || []).map(link => link.tags?.name).filter(Boolean)
  const characters = (art.art_fursonas || [])
    .map(link => ({ name: link.fursonas?.name, avatar: link.fursonas?.avatar_url }))
    .filter(character => character.name)
  return {
    id: art.id,
    title: art.title,
    image_url: art.image_url,
    thumbnail_url: art.thumbnail_url || art.image_url,
    is_nsfw: art.is_nsfw,
    created_date: art.upload_date,
    upload_date: art.upload_date,
    artist_name: artist?.nickname || '',
    artist_avatar: artist?.avatar_url,
    artist_is_friend: artist?.is_friend || false,
    characters,
    tags,
    tagNames: tags
  }
}

/** Строки справочника вместе с числом артов, по убыванию. */
const withCounts = async (table, linkTable, column, linkFilter = {}, sfwOnly = false) => {
  const [rows, links] = await Promise.all([
    select(table, { select: '*', order: `${table === 'persons' ? 'nickname' : 'name'}.asc` }),
    select(linkTable, sfwOnly
      ? { select: `${column},arts!inner(is_nsfw)`, 'arts.is_nsfw': 'is.false', ...linkFilter }
      : { select: column, ...linkFilter })
  ])
  const counts = new Map()
  for (const link of links) counts.set(link[column], (counts.get(link[column]) || 0) + 1)
  return rows
    .map(row => ({ ...row, count: counts.get(row.id) || 0 }))
    .sort((a, b) => b.count - a.count)
}

const findId = async (table, column, value) => (await selectOne(table, { select: 'id', [column]: `eq.${value}` }))?.id

const findOrCreate = async (table, column, value, extra = {}) =>
  (await findId(table, column, value)) || (await insert(table, { [column]: value, ...extra })).id

const defaultPersonId = () => findOrCreate('persons', 'nickname', DEFAULT_PERSON)

const createUnique = async (table, column, value, takenMessage, extra = {}) => {
  if (await findId(table, column, value)) throw new Error(takenMessage)
  return insert(table, { [column]: value, ...extra })
}

const tagIds = async (names) => {
  const ids = []
  for (const name of names) ids.push(await findOrCreate('tags', 'name', name))
  return ids
}

const characterIds = async (names) => {
  const ids = []
  for (const name of withDefaultCharacter(names)) {
    ids.push(await findId('fursonas', 'name', name) ||
      (await insert('fursonas', { name, person_id: await defaultPersonId() })).id)
  }
  return ids
}

const linkAll = async (table, column, artId, ids) => {
  if (!ids.length) return
  await adminDb(table, {
    method: 'POST',
    query: { on_conflict: `art_id,${column}` },
    prefer: 'resolution=ignore-duplicates',
    body: [...new Set(ids)].map(id => ({ art_id: artId, [column]: id }))
  })
}

// Сначала добавляем новые связи, потом убираем лишние: сбой не оставит арт без тегов
const replaceLinks = async (table, column, artId, ids) => {
  await linkAll(table, column, artId, ids)
  await remove(table, { art_id: `eq.${artId}`, ...(ids.length ? { [column]: `not.${idList(ids)}` } : {}) })
}

export const galleryApi = {
  async getFurryArts({ search = '', tags = [], artists = [], characters = [], showNsfw = false, sort = 'newest', limit = 24, offset = 0 } = {}) {
    const params = {
      // !inner только при отборе по художнику: иначе арты без художника пропадали бы из галереи
      select: `id,title,image_url,thumbnail_url,is_nsfw,upload_date,art_collaborators${artists.length ? '!inner' : ''}(persons${artists.length ? '!inner' : ''}(nickname,avatar_url,is_friend)),art_tags(tags(name)),art_fursonas(fursonas(name,avatar_url))`,
      'art_collaborators.role': 'eq.main_artist',
      is_nsfw: showNsfw ? undefined : 'is.false',
      order: ART_SORT[sort] || ART_SORT.newest,
    }
    // Поиск, теги и персонажи фильтруются здесь, поэтому страницу в этом случае
    // нарезаем после фильтра: limit в запросе терял бы совпадения
    // Имя художника лежит в связанной таблице, поэтому и этот порядок строится здесь
    const local = sort === 'artist' || needsClientFilter({ search, tags, characters })
    if (!local) Object.assign(params, { limit: limit || undefined, offset: offset || undefined })
    if (artists.length) params['art_collaborators.persons.nickname'] = `in.(${artists.map(quoted).join(',')})`

    const arts = (await select('arts', params)).map(toArt)
    if (!local) return arts
    const found = filterArts(arts, { search, tags, characters })
    if (sort === 'artist') found.sort((a, b) => !a.artist_name - !b.artist_name || a.artist_name.localeCompare(b.artist_name, 'ru'))
    return limit ? found.slice(offset, offset + limit) : found.slice(offset)
  },

  // sfwOnly: публичные счётчики не должны учитывать скрытые 18+
  async getFurryArtists({ sfwOnly = false } = {}) {
    const rows = await withCounts('persons', 'art_collaborators', 'person_id', { role: 'eq.main_artist' }, sfwOnly)
    return rows.map(row => ({ ...row, name: row.nickname, artCount: row.count }))
  },

  async getFurryTags({ sfwOnly = false } = {}) {
    return (await withCounts('tags', 'art_tags', 'tag_id', {}, sfwOnly)).map(row => ({ ...row, useCount: row.count }))
  },

  async getSpecies({ sfwOnly = false } = {}) {
    return (await withCounts('fursonas', 'art_fursonas', 'fursona_id', {}, sfwOnly)).map(row => ({ ...row, useCount: row.count }))
  },

  // ── Арты ──

  async addFurryArt(data) {
    const artistId = data.artist_nickname && await findOrCreate('persons', 'nickname', data.artist_nickname)
    const art = await insert('arts', {
      title: data.title,
      image_url: data.image_url,
      thumbnail_url: data.thumbnail_url || data.image_url,
      is_nsfw: !!data.is_nsfw
    })
    if (!art) throw new Error('Не удалось создать арт')
    if (!artistId) return art
    try {
      await adminDb('art_collaborators', { method: 'POST', body: { art_id: art.id, person_id: artistId, role: 'main_artist' } })
    } catch (error) {
      // Художника выбрали, но связь не записалась: убираем недосозданную запись
      await remove('arts', { id: `eq.${art.id}` }).catch(() => {})
      throw error
    }
    return art
  },

  async addArtTags(artId, names) {
    await linkAll('art_tags', 'tag_id', artId, await tagIds(names))
  },

  async addArtCharacters(artId, names) {
    await linkAll('art_fursonas', 'fursona_id', artId, await characterIds(names))
  },

  async updateArt(artId, data) {
    // Художника проверяем до записи: раньше неизвестный никнейм молча игнорировался
    const artistId = data.artist_nickname && await findId('persons', 'nickname', data.artist_nickname)
    if (data.artist_nickname && !artistId) throw new Error(`Художник «${data.artist_nickname}» не найден`)

    const patch = { title: data.title.trim(), is_nsfw: !!data.is_nsfw }
    if (data.created_date) patch.upload_date = data.created_date
    const art = await update('arts', artId, patch)
    if (!art) throw new Error('Арт не был обновлён')

    // Пустая строка — художника убрали; undefined — не трогаем
    if (data.artist_nickname === '') {
      await remove('art_collaborators', { art_id: `eq.${artId}`, role: 'eq.main_artist' })
    } else if (artistId) {
      // Один PATCH вместо DELETE+POST: при сбое между ними арт оставался без художника
      const changed = await adminDb('art_collaborators', {
        method: 'PATCH',
        query: { art_id: `eq.${artId}`, role: 'eq.main_artist', select: 'art_id' },
        prefer: 'return=representation',
        body: { person_id: artistId }
      })
      if (!changed?.length) {
        await adminDb('art_collaborators', { method: 'POST', body: { art_id: artId, person_id: artistId, role: 'main_artist' } })
      }
    }

    if (data.tags !== undefined) await replaceLinks('art_tags', 'tag_id', artId, await tagIds(data.tags || []))
    if (data.characters !== undefined) await replaceLinks('art_fursonas', 'fursona_id', artId, await characterIds(data.characters))
    return art
  },

  async setArtsNsfw(ids, isNsfw) {
    for (const part of chunks(ids)) {
      await adminDb('arts', { method: 'PATCH', query: { id: idList(part) }, body: { is_nsfw: !!isNsfw } })
    }
  },

  async addTagToArts(ids, tagName) {
    const tagId = await findId('tags', 'name', tagName)
    if (!tagId) throw new Error(`Тег «${tagName}» не найден`)
    await adminDb('art_tags', {
      method: 'POST',
      query: { on_conflict: 'art_id,tag_id' },
      prefer: 'resolution=ignore-duplicates',
      body: [...new Set(ids)].map(art_id => ({ art_id, tag_id: tagId }))
    })
  },

  // Связи с тегами, персонажами и художником удаляются каскадом
  deleteArt: (id) => remove('arts', { id: `eq.${id}` }),
  async deleteArts(ids) {
    for (const part of chunks(ids)) await remove('arts', { id: idList(part) })
  },

  // ── Справочники ──

  createArtist: (data) => createUnique('persons', 'nickname', data.nickname.trim(), 'Художник с таким никнеймом уже существует', {
    avatar_url: data.avatar_url || null,
    is_friend: !!data.is_friend
  }),
  updateArtist: (id, data) => update('persons', id, {
    nickname: data.nickname.trim(),
    avatar_url: data.avatar_url || null,
    is_friend: !!data.is_friend
  }),
  deleteArtist: (id) => remove('persons', { id: `eq.${id}` }),

  createTag: (data) => createUnique('tags', 'name', data.name.trim(), 'Тег с таким названием уже существует'),
  updateTag: (id, data) => update('tags', id, { name: data.name.trim() }),
  deleteTag: (id) => remove('tags', { id: `eq.${id}` }),

  async createCharacter(data) {
    return createUnique('fursonas', 'name', data.name.trim(), 'Персонаж с таким именем уже существует', {
      avatar_url: data.avatar_url || null,
      person_id: await defaultPersonId()
    })
  },
  updateCharacter: (id, data) => update('fursonas', id, { name: data.name.trim(), avatar_url: data.avatar_url || null }),
  deleteCharacter: (id) => remove('fursonas', { id: `eq.${id}` })
}
