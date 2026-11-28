import test from 'node:test'
import assert from 'node:assert/strict'
import { addedKeys, bannerProxyUrl, bloomlyToForm } from '../src/utils/bloomlyEvent.js'

test('событие Bloomly превращается в поля формы', () => {
  const form = bloomlyToForm({
    title: 'FURST CLASS 2026', slug: 'furst-class-2026', event_type: 'fursuit_walk',
    starts_on: '2026-11-28T00:00:00.000Z', ends_on: '2026-11-29T00:00:00.000Z',
    description: 'ko', translations: { ru: { description: 'по-русски' } },
    country_code: 'KR', city: 'Cheongju', location_name: 'Enford', address: null,
    website_url: null, registration_url: 'https://example.com'
  })
  assert.equal(form.event_type, 'meetup')
  assert.equal(form.event_date, '2026-11-28')
  assert.equal(form.event_end_date, '2026-11-29')
  assert.equal(form.description, 'по-русски')
  assert.equal(form.country, new Intl.DisplayNames(['ru'], { type: 'region' }).of('KR'))
  assert.equal(form.location, 'Enford')
  assert.equal(form.official_website, 'https://example.com')
})

test('однодневное событие без даты окончания', () => {
  const day = '2026-12-01T00:00:00.000Z'
  assert.equal(bloomlyToForm({ title: 'X', starts_on: day, ends_on: day }).event_end_date, '')
})

test('проксируются только баннеры Bloomly', () => {
  assert.equal(bannerProxyUrl('https://bloomly.fun/s3/bloomly/banners/a-1.webp'), '/api/bloomly/banners/a-1.webp')
  assert.equal(bannerProxyUrl('https://bloomly.fun/s3/bloomly/private/a.webp'), '')
  assert.equal(bannerProxyUrl(null), '')
})

test('уже добавленные события помечаются', () => {
  const isAdded = addedKeys([{ name: 'Pawska 2026', event_date: '2026-11-26' }])
  assert.ok(isAdded({ title: 'pawska 2026', starts_on: '2026-11-26T00:00:00.000Z' }))
  assert.ok(!isAdded({ title: 'Pawska 2026', starts_on: '2027-11-26T00:00:00.000Z' }))
})
