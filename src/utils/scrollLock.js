// Общая блокировка прокрутки: окна могут лежать друг на друге, и закрытие верхнего
// не должно возвращать прокрутку, пока открыто нижнее.
const owners = new Set()

const apply = () => globalThis.document?.documentElement.classList.toggle('scroll-lock', owners.size > 0)

export function setScrollLock(owner, locked) {
  if (locked) owners.add(owner)
  else owners.delete(owner)
  apply()
}
