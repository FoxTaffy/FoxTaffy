// Загрузка пачки файлов по одному: сбой одного не теряет уже загруженные.

/** uploadOne(file, index) → результат. Возвращает удачные результаты и список неудач { name, message }. */
export async function uploadBatch(files, uploadOne) {
  const results = []
  const failed = []
  for (const [index, file] of files.entries()) {
    try {
      results.push(await uploadOne(file, index))
    } catch (error) {
      failed.push({ name: file.name, message: error.message })
    }
  }
  return { results, failed }
}
