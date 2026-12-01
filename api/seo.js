// Страница мероприятия с его превью и sitemap.xml. Читает то же, что видит посетитель (роль anon).
import { readFile } from 'node:fs/promises'
import path from 'node:path'
import { escapeHtml, renderMeta, SITE_ORIGIN } from './meta.js'

const STATIC_PATHS = ['/', '/taffy', '/gallery', '/felix', '/events']
const plainText = (html) => String(html ?? '').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim()

export function registerSeo(app, { pgrstUrl, distDir }) {
  const query = async (params) => {
    const response = await fetch(`${pgrstUrl.replace(/\/$/, '')}/cons_public?${new URLSearchParams(params)}`)
    if (!response.ok) throw new Error(`PostgREST ${response.status}`)
    return response.json()
  }

  app.get('/seo/events/:slug', async (req, res) => {
    const { slug } = req.params
    if (!/^[a-zA-Z0-9-]+$/.test(slug)) return res.sendStatus(404)
    try {
      const html = await readFile(path.join(distDir, 'index.html'), 'utf8')
      // Старые ссылки по id открывает само приложение
      const column = /^[0-9a-f]{8}-[0-9a-f-]{27}$/i.test(slug) ? 'id' : 'slug'
      const [event] = await query({ select: '*', [column]: `eq.${slug}`, limit: 1 })
      res.setHeader('Cache-Control', 'no-cache')
      if (!event) {
        return res.status(404).type('html').send(renderMeta(html, {
          path: `/events/${slug}`, title: 'Мероприятие не найдено | FoxTaffy.gay', noindex: true
        }))
      }
      res.type('html').send(renderMeta(html, {
        path: `/events/${event.slug}`,
        title: `${event.meta_title || event.name} | FoxTaffy.gay`,
        description: event.meta_description || plainText(event.description).slice(0, 160),
        image: event.meta_image || event.avatar_url
      }))
    } catch (error) {
      console.error('SEO page error:', error)
      res.sendStatus(502) // nginx в этом случае отдаёт обычный index.html
    }
  })

  app.get('/seo/sitemap.xml', async (_req, res) => {
    try {
      const events = await query({ select: 'slug,updated_at', order: 'event_date.desc' })
      const entry = (url, modified) =>
        `  <url><loc>${escapeHtml(SITE_ORIGIN + url)}</loc>${modified ? `<lastmod>${modified.slice(0, 10)}</lastmod>` : ''}</url>`
      const urls = [...STATIC_PATHS.map(url => entry(url)), ...events.map(event => entry(`/events/${event.slug}`, event.updated_at))]
      res.type('application/xml').send(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>\n`)
    } catch (error) {
      console.error('Sitemap error:', error)
      res.sendStatus(502)
    }
  })
}
