import test from 'node:test'
import assert from 'node:assert/strict'
import { fileNameFor, fitWithin, outputType } from '../src/utils/imageEncode.js'
import { isReservedFolder, participationLabel, toLocalDay } from '../src/utils/eventUtils.js'
import { matchesFuzzySearch } from '../src/utils/searchUtils.js'
import { setScrollLock } from '../src/utils/scrollLock.js'
import { uploadBatch } from '../src/utils/uploadBatch.js'

test('прозрачные форматы не превращаются в JPEG, расширение соответствует содержимому', () => {
  assert.equal(outputType('image/png'), 'image/webp')
  assert.equal(outputType('image/jpeg'), 'image/jpeg')
  assert.equal(fileNameFor('арт.final.png', 'image/webp'), 'арт.final.webp')
  assert.equal(fileNameFor('banner', 'image/jpeg'), 'banner.jpg')
  assert.deepEqual(fitWithin(4000, 2000, 1000), { width: 1000, height: 500 })
  assert.deepEqual(fitWithin(100, 50, 1000), { width: 100, height: 50 })
})

test('общие папки загрузок защищены от удаления вместе с мероприятием', () => {
  assert.ok(isReservedFolder('banners') && isReservedFolder('avatars'))
  assert.ok(!isReservedFolder('furry-fest-a1b2'))
})

test('подпись участия не выдумывает посещение', () => {
  const past = { event_date: '2000-01-01' }
  assert.equal(participationLabel({ ...past, attendance_status: ['attended'] }), 'Посетил')
  assert.equal(participationLabel({ ...past, attendance_status: ['missed'] }), 'Пропустил')
  assert.equal(participationLabel({ ...past, attendance_status: ['planning'] }), 'Прошло')
  assert.equal(participationLabel({ event_date: '2999-01-01', attendance_status: ['planning'] }), 'Планирую')
})

test('дата без времени не сдвигается часовым поясом', () => {
  assert.equal(toLocalDay('2026-08-01').getDate(), 1)
})

test('короткое имя не совпадает с длинным запросом', () => {
  assert.equal(matchesFuzzySearch('taffy2', 'a'), false)
})

test('закрытие верхнего окна не снимает блокировку нижнего', () => {
  const classes = new Set()
  globalThis.document = { documentElement: { classList: { toggle: (name, on) => (on ? classes.add(name) : classes.delete(name)) } } }
  setScrollLock('wizard', true)
  setScrollLock('confirm', true)
  setScrollLock('confirm', false)
  assert.ok(classes.has('scroll-lock'))
  setScrollLock('wizard', false)
  assert.ok(!classes.has('scroll-lock'))
  delete globalThis.document
})

test('сбой одного фото в пачке не теряет остальные', async () => {
  const files = [{ name: 'a.jpg' }, { name: 'b.jpg' }, { name: 'c.jpg' }]
  const { results, failed } = await uploadBatch(files, async (file) => {
    if (file.name === 'b.jpg') throw new Error('Сбой сети')
    return file.name
  })
  assert.deepEqual(results, ['a.jpg', 'c.jpg'])
  assert.deepEqual(failed, [{ name: 'b.jpg', message: 'Сбой сети' }])
})
