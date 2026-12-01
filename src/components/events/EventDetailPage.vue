<template>
  <div class="showcase">
    <div v-if="loading" class="state-box" aria-busy="true">
      <i class="fas fa-spinner"></i>
      <p>Загружаем мероприятие…</p>
    </div>

    <div v-else-if="error" class="state-box" role="alert">
      <i class="fas fa-exclamation-triangle"></i>
      <h1>Ошибка загрузки</h1>
      <p>{{ error }}</p>
      <router-link to="/events" class="btn btn-primary">К мероприятиям</router-link>
    </div>

    <template v-else-if="event">
      <header class="stage">
        <div v-if="banner" class="poster">
          <img :src="banner" alt="">
          <img :src="banner" :alt="event.name">
        </div>
        <div v-else class="poster-empty"></div>
        <router-link to="/events" class="btn btn-sm">← Все мероприятия</router-link>
        <div class="stage-caption">
          <h1>{{ event.name }}</h1>
          <p v-if="event.subtitle">{{ event.subtitle }}</p>
          <p>
            <span>{{ dates }}</span>
            <span v-if="event.location || event.city">{{ event.location || event.city }}</span>
            <span v-if="event.attendees_count">{{ event.attendees_count }}+ участников</span>
          </p>
        </div>
      </header>

      <div class="deck is-content-first">
        <aside class="deck-side">
          <div v-if="upcoming" class="hero-card is-ok">
            <h2>{{ countdown }}</h2>
            <p>{{ statusLabels.join(' · ') || 'до начала' }}</p>
            <div class="btn-actions">
              <button type="button" class="btn" @click="addToCalendar">В календарь</button>
              <a v-if="officialSite" class="btn" :href="officialSite" target="_blank" rel="noopener noreferrer">Сайт</a>
            </div>
          </div>
          <div v-else-if="rating" class="hero-card">
            <b>{{ rating.toFixed(1) }}</b>
            <p>из 5 — моя оценка</p>
            <p v-if="statusLabels.length">{{ statusLabels.join(' · ') }}</p>
          </div>
          <div v-else class="hero-card">
            <h2>{{ reviewHidden ? 'Обзор готовится' : 'Прошло' }}</h2>
            <p>{{ statusLabels.join(' · ') || 'Впечатления и фото появятся позже.' }}</p>
          </div>

          <div v-if="visibleRatings.length" class="card score-list">
            <div v-for="rating in visibleRatings" :key="rating.key" class="score">
              <span>{{ rating.label }}</span>
              <progress class="meter" :value="rating.value" max="5"></progress>
              <b>{{ rating.value }}</b>
            </div>
          </div>

          <div class="card stack">
            <dl class="facts">
              <template v-if="event.city"><dt>Город</dt><dd>{{ event.city }}</dd></template>
              <template v-if="typeName"><dt>Тип</dt><dd>{{ typeName }}</dd></template>
              <template v-if="event.attendees_count"><dt>Участников</dt><dd>{{ event.attendees_count }}</dd></template>
              <template v-if="event.expected_visitors"><dt>Ожидалось</dt><dd>{{ event.expected_visitors }}</dd></template>
              <template v-if="roleLabels.length"><dt>Моя роль</dt><dd>{{ roleLabels.join(', ') }}</dd></template>
            </dl>
            <div v-if="eventFeatures.length" class="tag-row">
              <span v-for="feature in eventFeatures" :key="feature" class="tag">{{ feature }}</span>
            </div>
            <div v-if="officialSite || safeLinks.length" class="btn-actions">
              <a v-if="officialSite" class="btn btn-sm" :href="officialSite" target="_blank" rel="noopener noreferrer">{{ siteDomain }}</a>
              <a v-for="link in safeLinks" :key="link.id" class="btn btn-sm" :href="link.url" target="_blank" rel="noopener noreferrer">{{ link.title }}</a>
            </div>
          </div>
        </aside>

        <div class="deck-main">
          <blockquote v-if="reviewText" class="quote-card">{{ reviewText }}</blockquote>

          <div v-if="pros.length || cons.length" class="verdict">
            <div v-if="pros.length" class="card">
              <h3>Понравилось</h3>
              <ul><li v-for="(pro, i) in pros" :key="i">{{ pro }}</li></ul>
            </div>
            <div v-if="cons.length" class="card is-cons">
              <h3>Не понравилось</h3>
              <ul><li v-for="(con, i) in cons" :key="i">{{ con }}</li></ul>
            </div>
          </div>

          <template v-if="photos.length">
            <div class="group-head">
              <h2>Фото</h2>
              <button type="button" class="link-btn" @click="openPhotoGallery">весь альбом · {{ photos.length }}</button>
            </div>
            <div class="mosaic is-featured photo-wall">
              <button v-for="(photo, index) in wallPhotos" :key="photo.id" type="button" class="tile" :aria-label="photo.caption || `Фото ${index + 1}`" @click="openPhotoAtIndex(index)">
                <img :src="index === 0 ? photo.medium_url || photo.image_url : photo.thumbnail_url || photo.image_url" alt="" loading="lazy">
              </button>
              <button v-if="photos.length > wallPhotos.length" type="button" class="tile tile-more" @click="openPhotoGallery">+{{ photos.length - wallPhotos.length }}</button>
            </div>
          </template>

          <div class="card stack">
            <h3>О мероприятии</h3>
            <div v-if="event.description" class="prose" v-html="sanitizedDescription"></div>
            <p v-else class="prose">Описание пока не добавлено.</p>
          </div>

          <div v-if="showPurchases" class="card stack">
            <div class="row is-between is-wrap">
              <h3>Покупки</h3>
              <b v-if="purchases.length">{{ formatMoney(totalSpent) }}</b>
            </div>
            <p v-if="event.purchases_summary" class="prose">{{ event.purchases_summary }}</p>
            <div v-if="purchases.length" class="people">
              <div v-for="purchase in purchases" :key="purchase.id" class="person">
                <img v-if="purchase.image_url" class="thumb" :src="purchase.image_url" alt="">
                <div>
                  <b>{{ purchase.item_name }}</b>
                  <p>{{ [formatMoney(purchase.price), purchase.purchased_at && formatPurchaseDate(purchase.purchased_at)].filter(Boolean).join(' · ') }}</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </template>

    <div v-if="showPhotoGallery" class="album" role="dialog" aria-modal="true" aria-label="Фотоальбом">
      <div class="row is-between">
        <h2>Фотоальбом · {{ photos.length }}</h2>
        <button type="button" class="btn btn-sm" @click="closePhotoGallery">Закрыть</button>
      </div>
      <div class="mosaic">
        <button v-for="(photo, index) in photos" :key="photo.id" type="button" class="tile" :aria-label="photo.caption || `Фото ${index + 1}`" @click="openPhotoAtIndex(index)">
          <img :src="photo.thumbnail_url || photo.image_url" alt="" loading="lazy">
        </button>
      </div>
    </div>

    <div v-if="selectedPhotoIndex !== null" class="lightbox-overlay" role="dialog" aria-modal="true" @click.self="closePhotoModal">
      <img class="lightbox-image" :src="photos[selectedPhotoIndex].image_url" :alt="photos[selectedPhotoIndex].caption || event.name">
      <button type="button" class="lightbox-close" aria-label="Закрыть" @click="closePhotoModal"><i class="fas fa-times"></i></button>
      <button v-if="selectedPhotoIndex > 0" type="button" class="icon-btn lightbox-nav prev" aria-label="Предыдущее фото" @click="selectedPhotoIndex--"><i class="fas fa-chevron-left"></i></button>
      <button v-if="selectedPhotoIndex < photos.length - 1" type="button" class="icon-btn lightbox-nav next" aria-label="Следующее фото" @click="selectedPhotoIndex++"><i class="fas fa-chevron-right"></i></button>
      <p class="lightbox-caption">{{ selectedPhotoIndex + 1 }} / {{ photos.length }}</p>
    </div>
  </div>
</template>

<script setup>
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { furryApi } from '@/api'
import { ROLE_STATUSES } from '@/composables/useEventForm.js'
import { getAdminSession } from '@/utils/adminAuth.js'
import {
  ATTENDANCE, EVENT_TYPES, buildIcs, countdownLabel, daysUntil, eventDates, isReviewMissing, isUpcoming,
  overallRating, parseAttendance, ratingCategoriesFor, safeHttpUrl
} from '@/utils/eventUtils.js'
import { sanitizeHtml, stripHtml } from '@/utils/html'
import { SITE_ORIGIN, updateMetaTags } from '@/utils/meta'
import { setScrollLock } from '@/utils/scrollLock.js'

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const WALL_SIZE = 12

const route = useRoute()
const event = ref(null)
const links = ref([])
const photos = ref([])
const purchases = ref([])
const loading = ref(true)
const error = ref('')
const isAdmin = ref(false)
const selectedPhotoIndex = ref(null)
const showPhotoGallery = ref(false)

const upcoming = computed(() => isUpcoming(event.value))
const dates = computed(() => eventDates(event.value))
const countdown = computed(() => (daysUntil(event.value) < 0 ? 'Идёт сейчас' : countdownLabel(event.value)))
const banner = computed(() => event.value?.meta_image || event.value?.avatar_url || null)
const attendance = computed(() => parseAttendance(event.value?.attendance_status))
const statusLabels = computed(() => attendance.value.map(key => ATTENDANCE[key].label))
const roleLabels = computed(() => attendance.value.filter(key => ROLE_STATUSES.includes(key)).map(key => ATTENDANCE[key].label))
const typeName = computed(() => EVENT_TYPES[event.value?.event_type]?.single || event.value?.event_type)
const officialSite = computed(() => safeHttpUrl(event.value?.official_website))
const siteDomain = computed(() => (officialSite.value ? new URL(officialSite.value).hostname.replace(/^www\./, '') : ''))
const safeLinks = computed(() => links.value.filter(link => safeHttpUrl(link.url)))
// Первые снимки на стене, остальные — в альбоме
const wallPhotos = computed(() => photos.value.slice(0, photos.value.length > WALL_SIZE ? WALL_SIZE - 1 : WALL_SIZE))
const sanitizedDescription = computed(() => sanitizeHtml(event.value?.description))

// Тот же замок, что и на карточке: неопубликованный обзор видит только администратор
const reviewHidden = computed(() => !!event.value && isReviewMissing(event.value) && !isAdmin.value)
const visibleRatings = computed(() => {
  if (!event.value || upcoming.value || reviewHidden.value) return []
  return ratingCategoriesFor(event.value.event_type)
    .map(category => ({ ...category, value: event.value[category.key] }))
    .filter(rating => rating.value)
})
const rating = computed(() => (upcoming.value || reviewHidden.value ? 0 : overallRating(event.value)))
const reviewText = computed(() => (reviewHidden.value ? '' : stripHtml(event.value?.my_review).replace(/\r\n?/g, '\n')))
const pros = computed(() => (reviewHidden.value ? [] : event.value?.pros || []))
const cons = computed(() => (reviewHidden.value ? [] : event.value?.cons_text || []))

const showPurchases = computed(() => !reviewHidden.value && (purchases.value.length > 0 || !!event.value?.purchases_summary))
const totalSpent = computed(() => purchases.value.reduce((sum, purchase) => sum + (Number(purchase.price) || 0), 0))
const eventFeatures = computed(() => [
  event.value?.has_dealers_den && 'Торговая зона',
  event.value?.has_art_show && 'Арт-выставка',
  event.value?.has_fursuit_parade && 'Фурсьют-парад',
  event.value?.has_competitions && 'Конкурсы'
].filter(Boolean))

const formatMoney = (amount) => `${(Number(amount) || 0).toLocaleString('ru-RU')} ₽`
const formatPurchaseDate = (value) => new Date(value).toLocaleDateString('ru-RU', { day: 'numeric', month: 'short' })

// Номер запроса: ответ для прежнего slug не должен перезаписать новый
let latest = 0

async function load(slugOrId) {
  const id = ++latest
  loading.value = true
  error.value = ''
  event.value = null
  closePhotoModal()
  showPhotoGallery.value = false
  try {
    // Сессию выясняем до запросов: неопубликованный обзор база отдаёт только администратору
    const admin = await getAdminSession()
    if (id !== latest) return
    isAdmin.value = admin
    const found = UUID_RE.test(slugOrId)
      ? await furryApi.getEventById(slugOrId, { admin })
      : await furryApi.getEventBySlug(slugOrId, { admin })
    if (id !== latest) return
    if (!found) {
      error.value = 'Мероприятие не найдено'
      updateMetaTags({ title: 'Мероприятие не найдено | FoxTaffy.gay', noindex: true })
      return
    }
    const related = await Promise.allSettled([
      furryApi.getEventLinks(found.id), furryApi.getEventPhotos(found.id), furryApi.getEventPurchases(found.id, { admin })
    ])
    if (id !== latest) return
    ;[links.value, photos.value, purchases.value] = related.map(result => (result.status === 'fulfilled' ? result.value : []))
    event.value = found
    updateMetaTags({
      title: found.meta_title ? `${found.meta_title} | FoxTaffy.gay` : `${found.name} | FoxTaffy.gay`,
      description: found.meta_description || stripHtml(found.description).slice(0, 160) || undefined,
      url: `${SITE_ORIGIN}/events/${found.slug}`
    })
  } catch (err) {
    if (id !== latest) return
    console.error('Ошибка загрузки мероприятия:', err)
    error.value = err.message || 'Ошибка загрузки'
  } finally {
    if (id === latest) loading.value = false
  }
}

function addToCalendar() {
  const ics = buildIcs(event.value)
  if (!ics) return
  const url = URL.createObjectURL(new Blob([ics], { type: 'text/calendar;charset=utf-8' }))
  Object.assign(document.createElement('a'), { href: url, download: `${event.value.slug || event.value.id}.ics` }).click()
  URL.revokeObjectURL(url)
}

const lockOwner = Symbol('eventPhotos')
const syncLock = () => setScrollLock(lockOwner, showPhotoGallery.value || selectedPhotoIndex.value !== null)

function openPhotoGallery() {
  showPhotoGallery.value = true
}
function closePhotoGallery() {
  showPhotoGallery.value = false
}
function openPhotoAtIndex(index) {
  selectedPhotoIndex.value = index
}
function closePhotoModal() {
  selectedPhotoIndex.value = null
}
watch([showPhotoGallery, selectedPhotoIndex], syncLock)

function handleKeydown(e) {
  const index = selectedPhotoIndex.value
  if (index === null) {
    if (e.key === 'Escape') closePhotoGallery()
  } else if (e.key === 'ArrowLeft' && index > 0) selectedPhotoIndex.value--
  else if (e.key === 'ArrowRight' && index < photos.value.length - 1) selectedPhotoIndex.value++
  else if (e.key === 'Escape') closePhotoModal()
}

const path = route.name
watch(() => route.params.slug, (slug) => { if (route.name === path && slug) load(slug) })

onMounted(() => {
  window.addEventListener('keydown', handleKeydown)
  load(route.params.slug)
})

onBeforeUnmount(() => {
  latest++
  setScrollLock(lockOwner, false)
  window.removeEventListener('keydown', handleKeydown)
})
</script>
