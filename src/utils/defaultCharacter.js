// Собственный персонаж владельца: ставится арту, у которого не выбран никто другой
export const DEFAULT_CHARACTER = 'Тэффи'

export const withDefaultCharacter = (names) => (names?.length ? [...names] : [DEFAULT_CHARACTER])
