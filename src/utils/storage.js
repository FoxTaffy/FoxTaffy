/** Публичный URL загруженного файла (nginx отдаёт каталог storage/ как /media/). */
export function storageUrl(bucket, path) {
  return `/media/${bucket}/${path}`
}
