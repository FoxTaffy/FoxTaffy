import assert from 'node:assert/strict'
import { filterArts, needsClientFilter } from '../src/utils/galleryFilter.js'

const art = (title, tags = [], characters = [], artist_name = 'MAFI') =>
  ({ title, artist_name, tags, characters: characters.map(name => ({ name })) })

const arts = [
  art('Зимний патруль', ['зима', 'art'], ['Fox Taffy']),
  art('Лето', ['лето', 'artwork'], ['Felix'], 'Катя')
]
const titles = (options) => filterArts(arts, options).map(item => item.title)

// Русский запрос фильтрует, а не совпадает со всем
assert.deepEqual(titles({ search: 'зим' }), ['Зимний патруль'])
assert.deepEqual(titles({ search: 'катя' }), ['Лето'])
assert.deepEqual(titles({ search: 'нетакого' }), [])
assert.deepEqual(titles({ tags: ['лето'] }), ['Лето'])
// Тег — точное имя: «art» не цепляет «artwork»
assert.deepEqual(titles({ tags: ['art'] }), ['Зимний патруль'])
assert.deepEqual(titles({ characters: ['Fox Taffy'] }), ['Зимний патруль'])
assert.equal(needsClientFilter({ search: '  ' }), false)
assert.equal(needsClientFilter({ tags: ['x'] }), true)
