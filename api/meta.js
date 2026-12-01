// Подстановка мета-тегов в собранный index.html. Общая для сборки сайта и upload-api.
export const SITE_ORIGIN = 'https://foxtaffy.gay'

export const escapeHtml = (value) => String(value ?? '')
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

const setContent = (html, key, value) =>
  html.replace(new RegExp(`(<meta\\s+(?:name|property)="${key}"\\s+content=")[^"]*(")`),
    (_match, before, after) => `${before}${value}${after}`)

export function renderMeta(html, { path, title, description, image, noindex = false }) {
  const url = escapeHtml(`${SITE_ORIGIN}${path}`)
  let result = html.replace(/<title>[^<]*<\/title>/, () => `<title>${escapeHtml(title)}</title>`)
  const values = {
    'og:title': title, 'twitter:title': title,
    description, 'og:description': description, 'twitter:description': description
  }
  if (image) {
    const absolute = new URL(image, SITE_ORIGIN).href
    Object.assign(values, { 'og:image': absolute, 'twitter:image': absolute, 'vk:image': absolute })
  }
  for (const [key, value] of Object.entries(values)) {
    if (value) result = setContent(result, key, escapeHtml(value))
  }
  result = setContent(result, 'og:url', url)
  result = setContent(result, 'robots', noindex ? 'noindex, nofollow' : 'index, follow')
  return result.replace(/(<link rel="canonical" href=")[^"]*(")/, (_m, before, after) => `${before}${url}${after}`)
}
