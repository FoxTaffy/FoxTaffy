// Запускает настоящий upload-api на временной папке; PostgREST заменён заглушкой.
import test, { after, before } from 'node:test'
import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { createServer } from 'node:http'
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const PORT = 39002
const BASE = `http://127.0.0.1:${PORT}`
const PNG = Buffer.from('89504e470d0a1a0a0000000d49484452', 'hex')
const INDEX = '<title>x</title><meta name="robots" content="a"><meta property="og:title" content="a"><meta property="og:url" content="a"><link rel="canonical" href="a">'
let dir, server, stub

before(async () => {
  dir = await mkdtemp(path.join(tmpdir(), 'foxtaffy-api-'))
  await writeFile(path.join(dir, 'index.html'), INDEX)
  stub = createServer((req, res) => {
    const found = !req.url.includes('eq.missing')
    res.setHeader('Content-Type', 'application/json')
    res.end(JSON.stringify(found ? [{ slug: 'fest', name: 'Fest <"1">', updated_at: '2026-01-02T00:00:00Z' }] : []))
  })
  await new Promise(resolve => stub.listen(0, '127.0.0.1', resolve))
  server = spawn(process.execPath, [fileURLToPath(new URL('../index.js', import.meta.url))], {
    env: {
      PORT: String(PORT), STORAGE_DIR: dir, DIST_DIR: dir, ADMIN_SECRET_CODE: 'secret',
      ADMIN_SESSION_SECRET: 'session-secret', PGRST_JWT_SECRET: 'jwt-secret',
      PGRST_URL: `http://127.0.0.1:${stub.address().port}`
    }
  })
  await new Promise(resolve => server.stdout.once('data', resolve))
})

after(async () => {
  server.kill()
  stub.close()
  await rm(dir, { recursive: true, force: true })
})

const login = async (code) => {
  const response = await fetch(`${BASE}/upload/admin/login`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ code })
  })
  return { body: await response.json(), cookie: response.headers.get('set-cookie')?.split(';')[0] }
}

const upload = (cookie, name, content = PNG, type = 'image/png') => {
  const form = new FormData()
  form.append('path', name)
  form.append('file', new Blob([content], { type }), 'a.png')
  return fetch(`${BASE}/upload/gallery`, { method: 'POST', headers: cookie ? { Cookie: cookie } : {}, body: form })
}

test('без сессии нет ни записи в базу, ни загрузки', async () => {
  assert.equal((await fetch(`${BASE}/upload/admin/db/cons`)).status, 401)
  assert.equal((await upload(null, 'a.png')).status, 401)
})

test('вход выдаёт cookie только по верному коду, выход отзывает её', async () => {
  assert.equal((await login('wrong')).body.ok, false)
  const { cookie } = await login('secret')
  assert.equal((await fetch(`${BASE}/upload/admin/db/users`, { headers: { Cookie: cookie } })).status, 404)
  await fetch(`${BASE}/upload/admin/logout`, { method: 'POST', headers: { Cookie: cookie } })
  assert.equal((await fetch(`${BASE}/upload/admin/db/cons`, { headers: { Cookie: cookie } })).status, 401)
})

test('загружается только картинка по безопасному пути', async () => {
  const { cookie } = await login('secret')
  assert.equal((await upload(cookie, 'ok/a.png')).status, 200)
  assert.deepEqual(await readFile(path.join(dir, 'gallery/ok/a.png')), PNG)
  assert.equal((await upload(cookie, '../a.png')).status, 400)
  assert.equal((await upload(cookie, 'a.html')).status, 400)
  assert.equal((await upload(cookie, 'b.png', Buffer.from('<script>alert(1)</script>'))).status, 415)
})

test('страница мероприятия получает своё превью, чужой адрес — 404', async () => {
  const page = await fetch(`${BASE}/seo/events/fest`)
  const html = await page.text()
  assert.equal(page.status, 200)
  assert.match(html, /<title>Fest &lt;&quot;1&quot;&gt; \| FoxTaffy\.gay<\/title>/)
  assert.match(html, /canonical" href="https:\/\/foxtaffy\.gay\/events\/fest"/)
  assert.equal((await fetch(`${BASE}/seo/events/missing`)).status, 404)
  assert.match(await (await fetch(`${BASE}/seo/sitemap.xml`)).text(), /events\/fest<\/loc><lastmod>2026-01-02/)
})

test('загруженное видно в списке и удаляется, чужие пути не принимаются', async () => {
  const { cookie } = await login('secret')
  const call = (url, options = {}) => fetch(`${BASE}${url}`, { ...options, headers: { Cookie: cookie, 'Content-Type': 'application/json' } })
  await upload(cookie, 'list/a.png')
  assert.deepEqual((await (await call('/upload/gallery/list?prefix=list/')).json()).map(file => file.name), ['a.png'])
  assert.equal((await call('/upload/gallery', { method: 'DELETE', body: JSON.stringify({ path: '../index.html' }) })).status, 400)
  assert.equal((await call('/upload/gallery', { method: 'DELETE', body: JSON.stringify({ paths: ['list/a.png'] }) })).status, 200)
  assert.deepEqual(await (await call('/upload/gallery/list?prefix=list/')).json(), [])
})
