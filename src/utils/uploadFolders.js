// Папки загрузок: куда попадают оригиналы и копии
export const bucketFor = (folder) => (folder.startsWith('events/') ? 'convent' : 'gallery')

/**
 * Куда класть оригинал и копии. folder — путь ('arts', 'events/<папка>') или { photos_folder }.
 * Файлы мероприятия раскладываются по подпапкам original / thumbnails / medium.
 */
export function uploadFolders(folder) {
  const [root, name] = typeof folder === 'string' ? folder.split('/') : ['events', folder.photos_folder]
  if (root === 'events' && name && name !== 'temp') {
    const base = `events/${name}`
    return { original: `${base}/original`, thumbnail: `${base}/thumbnails`, medium: `${base}/medium` }
  }
  return { original: folder, thumbnail: `${folder}/thumbnails`, medium: `${folder}/medium` }
}
