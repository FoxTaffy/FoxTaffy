import { test } from 'node:test'
import assert from 'node:assert/strict'
import { DEFAULT_CHARACTER, withDefaultCharacter } from '../src/utils/defaultCharacter.js'

test('пустой список персонажей получает персонажа по умолчанию', () => {
  assert.deepEqual(withDefaultCharacter(), [DEFAULT_CHARACTER])
  assert.deepEqual(withDefaultCharacter([]), [DEFAULT_CHARACTER])
})

test('выбранные персонажи не дополняются', () => {
  assert.deepEqual(withDefaultCharacter(['Felix']), ['Felix'])
})
