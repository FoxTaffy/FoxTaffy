// Клиентская фильтрация артов. Буквы любых алфавитов сохраняются: прежняя версия
// вырезала всё кроме латиницы, и русский запрос совпадал со всеми артами.
const normalize = (value) => String(value ?? '')
  .normalize('NFKD')
  .replace(/[^\p{L}\p{N}]/gu, '')
  .toLowerCase()

export const needsClientFilter = ({ search = '', tags = [], characters = [] }) =>
  !!(normalize(search) || tags.length || characters.length)

/** search — подстрока в названии, художнике, тегах и персонажах; теги и персонажи — точное имя. */
export function filterArts(arts, { search = '', tags = [], characters = [] }) {
  const needle = normalize(search)
  const wantedTags = tags.map(normalize)
  const wantedCharacters = characters.map(normalize)

  return arts.filter(art => {
    if (needle) {
      const fields = [art.title, art.artist_name, ...art.tags, ...art.characters.map(c => c.name)]
      if (!fields.some(field => normalize(field).includes(needle))) return false
    }
    if (wantedTags.length && !art.tags.some(tag => wantedTags.includes(normalize(tag)))) return false
    if (wantedCharacters.length && !art.characters.some(c => wantedCharacters.includes(normalize(c.name)))) return false
    return true
  })
}
