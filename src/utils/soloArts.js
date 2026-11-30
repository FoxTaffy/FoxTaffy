import { DEFAULT_CHARACTER } from './defaultCharacter.js'

// Арты, где в базе отмечен только Тэффи, а на рисунке есть кто-то ещё.
// Когда второму персонажу поставят отметку в админке, id отсюда можно убрать
const NOT_SOLO_IDS = new Set([
  '164ed094-cb2d-4141-adef-bcc886d25ae3', // У костра
  'd6befd3c-3faa-432c-813a-fe2d9db9e016', // Розыскное фото
  '5a5ee788-9b99-4449-bc95-e9e33129d41d', // С днём рождения от друга
  '4116a657-de10-465e-a795-391e8eab3977', // Звёздный флаг
  '7a6db031-1647-4b62-b5e0-3ae5cbf08d43', // Клубничный поцелуй
  'b2283bed-1d23-4491-859d-843752c06fb4', // Чёрт и ангел
])

/** Арты, на которых Тэффи изображён один. */
export const soloArts = (arts) => arts.filter(art =>
  art.characters?.length === 1 &&
  art.characters[0].name === DEFAULT_CHARACTER &&
  !NOT_SOLO_IDS.has(art.id)
)
