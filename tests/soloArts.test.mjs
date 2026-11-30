import test from 'node:test'
import assert from 'node:assert/strict'
import { soloArts } from '../src/utils/soloArts.js'

const art = (id, ...names) => ({ id, characters: names.map(name => ({ name })) })

test('остаются только арты с одним Тэффи', () => {
  const arts = [art('a', 'Тэффи'), art('b', 'Тэффи', 'Felix'), art('c', 'Felix'), art('d')]
  assert.deepEqual(soloArts(arts).map(a => a.id), ['a'])
})

test('арт с неотмеченным вторым персонажем исключён', () => {
  assert.deepEqual(soloArts([art('7a6db031-1647-4b62-b5e0-3ae5cbf08d43', 'Тэффи')]), [])
})
