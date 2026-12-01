// Боты мессенджеров не выполняют JS: для каждого постоянного адреса собирается свой HTML
// с его заголовком и описанием. 404.html nginx отдаёт на неизвестные адреса с кодом 404.
import { renderMeta } from '../api/meta.js'
import pages from './pages.json' with { type: 'json' }

export default function staticPages() {
  return {
    name: 'static-pages',
    enforce: 'post',
    generateBundle(_options, bundle) {
      const index = bundle['index.html']?.source
      if (!index) return
      for (const page of pages.filter(item => item.path !== '/')) {
        this.emitFile({ type: 'asset', fileName: `${page.path.slice(1)}.html`, source: renderMeta(String(index), page) })
      }
    }
  }
}
