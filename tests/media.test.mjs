import test from 'node:test'
import assert from 'node:assert/strict'
import { bucketFor, uploadFolders } from '../src/utils/uploadFolders.js'

test('файлы мероприятия раскладываются по подпапкам в своём бакете', () => {
  assert.deepEqual(uploadFolders({ photos_folder: 'fest' }), {
    original: 'events/fest/original', thumbnail: 'events/fest/thumbnails', medium: 'events/fest/medium'
  })
  assert.equal(uploadFolders('events/fest/original').original, 'events/fest/original')
  assert.equal(uploadFolders('arts').original, 'arts')
  assert.equal(uploadFolders('arts').thumbnail, 'arts/thumbnails')
  assert.equal(uploadFolders('events/temp').original, 'events/temp')
  assert.equal(bucketFor('events/fest/original'), 'convent')
  assert.equal(bucketFor('arts'), 'gallery')
})
