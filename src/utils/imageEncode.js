// Перекодирование картинок перед загрузкой.
// JPEG не умеет прозрачность, а canvas теряет анимацию: формат результата зависит от исходника.
const EXTENSIONS = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'image/gif': 'gif', 'image/avif': 'avif' }

export const outputType = (sourceType) => (sourceType === 'image/png' || sourceType === 'image/webp' ? 'image/webp' : 'image/jpeg')

/** Имя с расширением, соответствующим настоящему содержимому: nginx выбирает Content-Type по нему. */
export const fileNameFor = (name, type) => `${String(name || 'image').replace(/\.[^.]*$/, '')}.${EXTENSIONS[type] || 'jpg'}`

export const toFile = (blob, name) => new File([blob], fileNameFor(name, blob.type), { type: blob.type })

/** Размеры, вписанные в квадрат side × side с сохранением пропорций (без увеличения). */
export function fitWithin(width, height, side) {
  const scale = Math.min(1, side / Math.max(width, height))
  return { width: Math.max(1, Math.round(width * scale)), height: Math.max(1, Math.round(height * scale)) }
}

const loadImage = (file) => new Promise((resolve, reject) => {
  const img = new Image()
  const url = URL.createObjectURL(file)
  img.onload = () => { URL.revokeObjectURL(url); resolve(img) }
  img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('Ошибка загрузки изображения')) }
  img.src = url
})

export async function encodeImage(file, { side, quality }) {
  const img = await loadImage(file)
  const { width, height } = fitWithin(img.width, img.height, side)
  const canvas = Object.assign(document.createElement('canvas'), { width, height })
  const ctx = canvas.getContext('2d')
  ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(img, 0, 0, width, height)
  return new Promise((resolve, reject) => canvas.toBlob(
    blob => (blob ? resolve(blob) : reject(new Error('Ошибка обработки изображения'))),
    outputType(file.type), quality
  ))
}
