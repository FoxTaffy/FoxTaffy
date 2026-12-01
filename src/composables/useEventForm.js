import { computed, reactive, ref, toRaw } from 'vue'
import { furryApi } from '@/api'
import { RATING_CATEGORIES, isReservedFolder, isUpcoming, parseAttendance, ratingCategoriesFor, safeHttpUrl, slugify, toDateInput } from '@/utils/eventUtils.js'

export const EVENT_FORM_KEY = Symbol('eventForm')

export const MAIN_STATUSES = ['planning', 'registered', 'ticket_purchased', 'attended', 'missed', 'cancelled']
export const ROLE_STATUSES = ['vip', 'sponsor', 'volunteer']
const SLUG_RE = /^[a-z0-9-]+$/
const PHOTO_NOT_FOUND = 'Фотография не найдена'

export const emptyEventForm = () => ({
  id: null,
  name: '', slug: '', subtitle: '', description: '',
  event_date: '', event_end_date: '', announced_date: '',
  event_type: 'convention',
  attendance_status: 'planning', attendance_roles: [],
  location: '', city: '', country: '', official_website: '',
  meta_image: '', avatar_url: '',
  expected_visitors: null, attendees_count: null,
  has_dealers_den: false, has_art_show: false, has_fursuit_parade: false,
  review_completed: false, my_review: '', pros: [], cons_text: [],
  rating_organization: null, rating_program: null, rating_atmosphere: null,
  rating_location: null, rating_participants: null, rating_food: null,
  purchases_summary: '', purchase_items: [],
  photos_folder: ''
})

// Поля, которые формируют карточку-«шаблон» при дублировании: без дат, оценок и фото
const TEMPLATE_FIELDS = [
  'name', 'subtitle', 'description', 'event_type', 'location', 'city', 'country', 'official_website',
  'expected_visitors', 'has_dealers_den', 'has_art_show', 'has_fursuit_parade'
]

const numberOrNull = (value) => (value === '' || value === null || value === undefined || Number.isNaN(Number(value)) ? null : Number(value))
const nonBlank = (list) => (list || []).map(item => String(item).trim()).filter(Boolean)

function fromEvent(event) {
  const form = emptyEventForm()
  for (const key of Object.keys(form)) {
    if (event[key] !== undefined && event[key] !== null) form[key] = event[key]
  }
  const attendance = parseAttendance(event.attendance_status)
  Object.assign(form, {
    id: event.id,
    event_date: toDateInput(event.event_date),
    event_end_date: toDateInput(event.event_end_date),
    announced_date: toDateInput(event.announced_date),
    attendance_status: attendance.find(key => MAIN_STATUSES.includes(key)) || 'planning',
    attendance_roles: attendance.filter(key => ROLE_STATUSES.includes(key)),
    pros: [...(event.pros || [])],
    cons_text: [...(event.cons_text || [])],
    purchase_items: []
  })
  return form
}

export function useEventForm(notify) {
  const open = ref(false)
  const form = reactive(emptyEventForm())
  const photos = ref([])      // уже сохранённые (есть id) и загруженные, но ещё не записанные в БД (isNew)
  const removedPhotoIds = ref([])
  const step = ref('main')
  const saving = ref(false)
  const loading = ref(false)
  const uploading = ref(false)
  const progress = ref(0)
  const baseline = ref('')
  const loadFailed = ref(false)
  // Хвост папки нового мероприятия: два события с одним названием не должны делить файлы
  const folderSuffix = ref('')
  // Номер открытия окна: ответы, пришедшие от прошлого открытия, отбрасываются
  let session = 0
  // Файлы, загруженные в этом окне: { path, url }. Не попавшие в базу удаляются при закрытии
  let uploads = []
  let kept = new Set()

  const isPast = computed(() => !!form.event_date && !isUpcoming({ event_date: form.event_date, event_end_date: form.event_end_date }))
  const basicsValid = computed(() => form.name.trim().length >= 3 && !!form.event_date)
  const rangeValid = computed(() => !form.event_end_date || form.event_end_date >= form.event_date)
  const placeValid = computed(() => !!form.location?.trim())
  const siteValid = computed(() => !form.official_website?.trim() || !!safeHttpUrl(form.official_website.trim()))
  const isCount = (value) => value === '' || value === null || value === undefined || (Number.isInteger(Number(value)) && Number(value) >= 0)
  const numbersValid = computed(() => isCount(form.expected_visitors) && isCount(form.attendees_count) &&
    form.purchase_items.every(item => !(Number(item.price) < 0)))
  const autoSlug = computed(() => slugify(form.name))
  const slugValid = computed(() => !form.slug || SLUG_RE.test(form.slug))
  const valid = computed(() => basicsValid.value && rangeValid.value && slugValid.value &&
    placeValid.value && siteValid.value && numbersValid.value)
  // Что мешает сохранить: показывается в окне мастера
  const problem = computed(() => {
    if (loadFailed.value) return 'Покупки и фото не загрузились: закройте окно и откройте снова'
    if (!basicsValid.value) return 'Укажите название (от 3 символов) и дату начала'
    if (!rangeValid.value) return 'Окончание раньше начала'
    if (!slugValid.value) return 'Адрес страницы: только латиница, цифры и дефис'
    if (!placeValid.value) return 'Укажите площадку (шаг «Место и масштаб»)'
    if (!siteValid.value) return 'Сайт должен быть ссылкой вида https://…'
    if (!numbersValid.value) return 'Числа гостей и цены не могут быть отрицательными'
    return ''
  })

  const steps = computed(() => [
    { id: 'main', title: 'Основное' },
    { id: 'place', title: 'Место и масштаб' },
    ...(isPast.value ? [{ id: 'review', title: 'Отзыв' }] : []),
    { id: 'purchases', title: 'Покупки' },
    { id: 'gallery', title: 'Фото' }
  ])
  const stepIndex = computed(() => steps.value.findIndex(item => item.id === step.value))

  const ratingCategories = computed(() => ratingCategoriesFor(form.event_type))
  const overall = computed(() => {
    const values = ratingCategories.value.map(category => Number(form[category.key])).filter(value => value > 0)
    return values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : 0
  })

  const signature = computed(() => JSON.stringify([form, photos.value.map(photo => photo.id || photo.image_url), removedPhotoIds.value]))
  const dirty = computed(() => open.value && signature.value !== baseline.value)

  // Папка файлов события; после первой загрузки её фиксируем, иначе правка названия/slug «разъединит» файлы
  const folder = computed(() => {
    if (form.photos_folder) return form.photos_folder
    const base = form.slug || autoSlug.value || 'event'
    return form.id && !isReservedFolder(base) ? base : `${base}-${folderSuffix.value}`
  })
  const lockFolder = () => { if (!form.photos_folder) form.photos_folder = folder.value }

  function begin(next, nextPhotos = []) {
    session++
    uploads = []
    kept = new Set()
    folderSuffix.value = Math.random().toString(36).slice(2, 6)
    Object.assign(form, emptyEventForm(), next)
    photos.value = nextPhotos
    removedPhotoIds.value = []
    loadFailed.value = false
    loading.value = false
    uploading.value = false
    progress.value = 0
    step.value = 'main'
    open.value = true
    baseline.value = signature.value
  }

  async function openFor(event = null, startStep = 'main') {
    if (!event) return begin({})
    // Сначала открываем окно с данными события, докачиваем покупки и фото
    begin(fromEvent(event))
    step.value = startStep
    loading.value = true
    const mine = session
    try {
      const [purchases, savedPhotos] = await Promise.all([furryApi.getEventPurchases(event.id, { admin: true }), furryApi.getEventPhotos(event.id)])
      if (mine !== session) return
      form.purchase_items = purchases.map(item => ({
        name: item.item_name, price: numberOrNull(item.price), image: item.image_url || '', purchasedAt: item.purchased_at
      }))
      photos.value = savedPhotos
      baseline.value = signature.value
    } catch (err) {
      if (mine !== session) return
      // Сохранять нельзя: пустой список покупок заменил бы настоящий
      loadFailed.value = true
      notify(`Не удалось загрузить покупки и фото: ${err.message}`, 'error')
    } finally {
      if (mine === session) loading.value = false
    }
  }

  /** Запоминает файл, загруженный из окна: { path, url }. */
  const trackUpload = ({ path, url } = {}) => { if (path) uploads.push({ path, url }) }

  function openDraft(values, files = []) {
    begin(values)
    files.forEach(path => trackUpload({ path, url: values.meta_image }))
    baseline.value = '' // черновик ещё не сохранён: закрытие спросит подтверждение
  }

  function openCopy(event) {
    const template = Object.fromEntries(TEMPLATE_FIELDS.map(key => [key, event[key] ?? emptyEventForm()[key]]))
    template.name = `${event.name} (копия)`
    begin(template)
  }

  function buildPayload() {
    const payload = { ...toRaw(form) }
    payload.slug = payload.slug || autoSlug.value || `event-${Date.now()}`
    payload.photos_folder = payload.photos_folder || folder.value
    payload.attendance_status = [payload.attendance_status || 'planning', ...payload.attendance_roles]
    payload.pros = nonBlank(payload.pros)
    payload.cons_text = nonBlank(payload.cons_text)
    payload.expected_visitors = numberOrNull(payload.expected_visitors)
    payload.attendees_count = numberOrNull(payload.attendees_count)
    // Оценки категорий, которых у этого типа нет, не должны попадать в средний рейтинг на сайте
    RATING_CATEGORIES.forEach(({ key }) => {
      if (!ratingCategories.value.some(category => category.key === key)) payload[key] = null
    })
    delete payload.attendance_roles
    delete payload.purchase_items
    // Пустые строки → null: в БД не должно быть '' вместо отсутствующего значения
    for (const key of Object.keys(payload)) {
      if (typeof payload[key] === 'string' && !payload[key].trim()) payload[key] = null
    }
    return payload
  }

  async function save() {
    if (!valid.value || saving.value || loading.value || loadFailed.value) return null
    saving.value = true
    const keep = (...urls) => urls.forEach(url => url && kept.add(url))
    try {
      const payload = buildPayload()
      const saved = form.id ? await furryApi.updateEvent(form.id, payload) : await furryApi.createEvent(payload)
      // Сразу запоминаем id: если шаги ниже упадут, повторное сохранение обновит событие, а не создаст копию
      form.id = saved.id
      Object.assign(form, { slug: saved.slug, photos_folder: saved.photos_folder || form.photos_folder })
      keep(payload.meta_image, payload.avatar_url)

      const purchases = form.purchase_items.filter(item => item.name.trim())
      await furryApi.saveEventPurchases(saved.id, purchases.map(item => ({ ...item, price: item.price ?? 0 })))
      keep(...purchases.map(item => item.image))

      // Удалённые убираем из очереди по одному: после сбоя повтор продолжит с того же места
      while (removedPhotoIds.value.length) {
        const [id] = removedPhotoIds.value
        await furryApi.deleteEventPhoto(id).catch(err => { if (err.message !== PHOTO_NOT_FOUND) throw err })
        removedPhotoIds.value = removedPhotoIds.value.slice(1)
      }
      const fresh = photos.value.filter(photo => photo.isNew)
      if (fresh.length) await furryApi.saveEventPhotos(saved.id, fresh)
      fresh.forEach(photo => keep(photo.image_url, photo.thumbnail_url, photo.medium_url))

      discardUploads()
      open.value = false
      photos.value = []
      return saved
    } catch (err) {
      notify(`Ошибка сохранения: ${err.message}`, 'error')
      return null
    } finally {
      saving.value = false
    }
  }

  const photoUploads = (list) => list.flatMap(photo => [
    { path: photo.file_path, url: photo.image_url },
    { path: photo.thumbnail_path, url: photo.thumbnail_url },
    { path: photo.medium_path, url: photo.medium_url }
  ])

  async function dropFiles(files) {
    if (!files.length) return
    const { mediaApi } = await import('@/api/media.js')
    await Promise.allSettled(files.map(path => mediaApi.deleteFile(path)))
  }

  // Удаляет всё загруженное из окна, на что не осталось ссылок в базе
  function discardUploads() {
    const orphans = uploads.filter(file => !kept.has(file.url)).map(file => file.path)
    uploads = []
    dropFiles([...new Set(orphans)])
  }

  async function uploadPhotos(files) {
    const list = [...files].filter(file => file.type.startsWith('image/'))
    if (!list.length || uploading.value || loading.value || loadFailed.value) return
    if (!form.name.trim()) {
      notify('Сначала укажите название мероприятия', 'warning')
      return
    }
    uploading.value = true
    progress.value = 0
    const mine = session
    const stale = () => mine !== session || !open.value
    try {
      const { mediaApi } = await import('@/api/media.js')
      lockFolder()
      const { results, failed } = await mediaApi.uploadEventPhotos(list, { photos_folder: folder.value }, (total) => { if (!stale()) progress.value = total })
      // Окно закрыли или открыли другое событие, пока шла загрузка
      if (stale()) return await dropFiles(photoUploads(results).map(file => file.path).filter(Boolean))
      photoUploads(results).forEach(trackUpload)
      photos.value = [...photos.value, ...results.map(result => ({ ...result, isNew: true }))]
      if (results.length) notify(`Загружено фото: ${results.length}. Они сохранятся вместе с мероприятием`, 'success')
      if (failed.length) notify(`Не загрузились (${failed.length}): ${failed.map(item => item.name).join(', ')}. ${failed[0].message}`, 'error')
    } catch (err) {
      if (!stale()) notify(`Ошибка загрузки: ${err.message}`, 'error')
    } finally {
      if (mine === session) {
        uploading.value = false
        progress.value = 0
      }
    }
  }

  function removePhoto(photo) {
    photos.value = photos.value.filter(item => item !== photo)
    if (photo.id) removedPhotoIds.value = [...removedPhotoIds.value, photo.id]
    else dropFiles([photo.file_path, photo.thumbnail_path, photo.medium_path].filter(Boolean))
  }

  // Закрытие без сохранения: загруженные, но не записанные файлы удаляем из хранилища
  function close() {
    discardUploads()
    open.value = false
    photos.value = []
  }

  return {
    open, form, photos, step, steps, stepIndex, saving, loading, uploading, progress,
    isPast, basicsValid, rangeValid, slugValid, siteValid, valid, problem, loadFailed, trackUpload, autoSlug, ratingCategories, overall, dirty,
    folder, lockFolder, openFor, openCopy, openDraft, save, close, uploadPhotos, removePhoto
  }
}

