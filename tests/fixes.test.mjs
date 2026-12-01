import test from 'node:test'
import assert from 'node:assert/strict'
import { slugify } from '../src/utils/eventUtils.js'
import { renderMeta } from '../api/meta.js'

test('адрес мероприятия не начинается и не кончается дефисом', () => {
  assert.equal(slugify('"I luv it"', 50), 'i-luv-it')
  assert.equal(slugify('Зимний лес — 2026'), 'zimniy-les-2026')
})

test('мета-теги подставляются с экранированием и без подстановок $', () => {
  const html = '<title>a</title><meta property="og:title" content="a"><meta property="og:image" content="a">'
  const out = renderMeta(html, { path: '/x', title: '$& "<b>"', image: '/media/a b.jpg' })
  assert.match(out, /<title>\$&amp; &quot;&lt;b&gt;&quot;<\/title>/)
  assert.match(out, /og:image" content="https:\/\/foxtaffy\.gay\/media\/a%20b\.jpg"/)
})
