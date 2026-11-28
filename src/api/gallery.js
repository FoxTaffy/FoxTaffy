import { select, selectOne, adminDb, insert, update, remove, idList } from './client.js'

const ART_SORT = {
  newest: 'upload_date.desc',
  oldest: 'upload_date.asc',
  alphabetical: 'title.asc',
  'alphabetical-desc': 'title.desc',
  artist: 'upload_date.desc'
}

const DEFAULT_PERSON = 'Fox Taffy'

const normalize = (value = '') => String(value || '')
  .normalize('NFKD')
  .replace(/[@#_]/g, '')
  .replace(/\s+/g, '')
  .replace(/[^a-zA-Z0-9]/g, '')
  .toLowerCase()

const matches = (term = '', candidate = '') => {
  const needle = normalize(term)
  if (!needle) return true
  const haystack = normalize(candidate)
  return !!haystack && (haystack.includes(needle) || needle.includes(haystack))
}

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
    artist_name: artist?.nickname || 'Неизвестно',
    artist_avatar: artist?.avatar_url,
    artist_is_friend: artist?.is_friend || false,
    characters,
    tags,
    tagNames: tags
  }
}

/** Строки справочника вместе с числом артов, по убыванию. */
const withCounts = async (table, linkTable, column, linkFilter = {}) => {
  const [rows, links] = await Promise.all([
    select(table, { select: '*', order: `${table === 'persons' ? 'nickname' : 'name'}.asc` }),
    select(linkTable, { select: column, ...linkFilter })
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

export const galleryApi = {
  async getFurryArts({ search = '', tags = [], artists = [], characters = [], showNsfw = false, sort = 'newest', limit = 24, offset = 0 } = {}) {
    const params = {
      select: 'id,title,image_url,thumbnail_url,is_nsfw,upload_date,art_collaborators!inner(persons!inner(nickname,avatar_url,is_friend)),art_tags(tags(name)),art_fursonas(fursonas(name,avatar_url))',
      'art_collaborators.role': 'eq.main_artist',
      title: search.trim() ? `ilike.*${search.trim()}*` : undefined,
      is_nsfw: showNsfw ? undefined : 'is.false',
      order: ART_SORT[sort] || ART_SORT.newest,
      limit: limit || undefined,
      offset: offset || undefined
    }
    if (artists.length) params['art_collaborators.persons.nickname'] = `in.(${artists.map(quoted).join(',')})`

    let arts = (await select('arts', params)).map(toArt)
    if (search.trim()) {
      arts = arts.filter(art => [art.title, art.artist_name, art.tags.join(' '), art.characters.map(c => c.name).join(' ')]
        .some(value => matches(search, value)))
    }
    if (tags.length) arts = arts.filter(art => tags.some(tag => art.tags.some(own => matches(tag, own))))
    if (characters.length) arts = arts.filter(art => characters.some(name => art.characters.some(own => matches(name, own.name))))
    return arts
  },

  async getFurryArtists() {
    const rows = await withCounts('persons', 'art_collaborators', 'person_id', { role: 'eq.main_artist' })
    return rows.map(row => ({ ...row, name: row.nickname, artCount: row.count }))
  },

  async getFurryTags() {
    return (await withCounts('tags', 'art_tags', 'tag_id')).map(row => ({ ...row, useCount: row.count }))
  },

  async getSpecies() {
    return (await withCounts('fursonas', 'art_fursonas', 'fursona_id')).map(row => ({ ...row, useCount: row.count }))
  },

  async loadAllData(options = {}) {
    const results = await Promise.allSettled([
      this.getFurryArts(options), this.getFurryArtists(), this.getFurryTags(), this.getSpecies()
    ])
    const [arts, artists, tags, characters] = results.map(result => {
      if (result.status === 'fulfilled') return result.value
      console.error('Ошибка загрузки галереи:', result.reason)
      return []
    })
    return { arts, artists, tags, characters }
  },

  // ── Арты ──

  async addFurryArt(data) {
    const artistId = await findOrCreate('persons', 'nickname', data.artist_nickname)
    const art = await insert('arts', {
      title: data.title,
      image_url: data.image_url,
      thumbnail_url: data.thumbnail_url || data.image_url,
      is_nsfw: !!data.is_nsfw
    })
    if (!art) throw new Error('Не удалось создать арт')
    await adminDb('art_collaborators', { method: 'POST', body: { art_id: art.id, person_id: artistId, role: 'main_artist' } })
    return art
  },

  async addArtTags(artId, names) {
    for (const name of names) {
      const tagId = await findOrCreate('tags', 'name', name)
      await adminDb('art_tags', { method: 'POST', body: { art_id: artId, tag_id: tagId } })
    }
  },

  async addArtCharacters(artId, names) {
    for (const name of names) {
      const fursonaId = await findId('fursonas', 'name', name) ||
        (await insert('fursonas', { name, person_id: await defaultPersonId() })).id
      await adminDb('art_fursonas', { method: 'POST', body: { art_id: artId, fursona_id: fursonaId } })
    }
  },

  async updateArt(artId, data) {
    const patch = { title: data.title.trim(), is_nsfw: !!data.is_nsfw }
    if (data.created_date) patch.upload_date = data.created_date
    const art = await update('arts', artId, patch)
    if (!art) throw new Error('Арт не был обновлён')

    const artistId = data.artist_nickname && await findId('persons', 'nickname', data.artist_nickname)
    if (artistId) {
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

    if (data.tags !== undefined) {
      await remove('art_tags', { art_id: `eq.${artId}` })
      await this.addArtTags(artId, data.tags || [])
    }
    if (data.characters !== undefined) {
      await remove('art_fursonas', { art_id: `eq.${artId}` })
      await this.addArtCharacters(artId, data.characters || [])
    }
    return art
  },

  async setArtsNsfw(ids, isNsfw) {
    await adminDb('arts', { method: 'PATCH', query: { id: idList(ids) }, body: { is_nsfw: !!isNsfw } })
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
  deleteArts: (ids) => remove('arts', { id: idList(ids) }),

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
