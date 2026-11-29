const COLORS = ['FF7B25', '4CAF50', '2196F3', '9C27B0', 'FF5722']
const BRAND = COLORS[0]

const url = (name, color, size) => {
  const initial = encodeURIComponent(name ? name.charAt(0).toUpperCase() : '?')
  return `https://ui-avatars.com/api/?name=${initial}&background=${color}&color=ffffff&size=${size}&bold=true&format=png`
}

/** Заглушка художника: цвет зависит от длины имени. */
export const artistAvatar = (name, size = 64) => url(name, COLORS[(name?.length || 0) % COLORS.length], size)

export const characterAvatar = (name, size = 64) => url(name, BRAND, size)
