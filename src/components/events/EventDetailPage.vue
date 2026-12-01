<template>
  <div ref="root" class="story-page show event-page" :class="{ 'is-ready': ready }">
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
      <PageHero
        :key="event.id"
        :word="String(eventYear(event) || 'EVENT')"
        :eyebrow="[typeName, dates].filter(Boolean).join(' · ')"
        :title="event.name"
        :lead="event.subtitle || event.location || event.city || ''"
        :stats="heroStats"
        :strip="stripImages"
      >
        <template #back>
          <router-link to="/events" class="back reveal">← Все мероприятия</router-link>
        </template>

        <button v-if="upcoming" type="button" class="btn btn-primary" @click="addToCalendar">В календарь</button>
        <a v-else-if="photos.length" href="#photos" class="btn btn-primary" @click.prevent="scrollToId('photos')">
          Смотреть фото <font-awesome-icon :icon="['fas', 'chevron-down']" />
        </a>
        <a v-if="officialSite" class="btn btn-ghost" :href="officialSite" target="_blank" rel="noopener noreferrer">{{ siteDomain }}</a>
        <a v-for="link in safeLinks" :key="link.id" class="btn btn-ghost" :href="link.url" target="_blank" rel="noopener noreferrer">{{ link.title }}</a>

        <template #media>
          <div class="frame">
            <div class="frame-art">
              <div v-if="banner" class="poster">
                <img :src="banner" alt="">
                <img :src="banner" :alt="event.name">
              </div>
              <div v-else class="poster-empty">{{ event.name }}</div>
            </div>
            <span v-if="upcoming" class="frame-tag">{{ countdown }}</span>
            <span v-else-if="statusLabels.length" class="frame-tag">{{ statusLabels.join(' · ') }}</span>
          </div>
        </template>
      </PageHero>

      <section v-if="reviewText || visibleRatings.length || pros.length || cons.length || reviewHidden" class="section">
        <div class="wrap">
          <p class="eyebrow reveal">Впечатления</p>
          <h2 class="section-title reveal">Как это <span class="grad-text">было</span></h2>

          <p v-if="reviewHidden" class="panel reveal">Обзор готовится: впечатления появятся позже.</p>
          <blockquote v-if="reviewText" class="quote reveal">{{ reviewText }}</blockquote>

          <div v-if="visibleRatings.length" class="scores">
            <div v-for="(item, i) in visibleRatings" :key="item.key" class="reveal" :style="{ '--d': `${i * 60}ms` }">
              <div class="score-card panel">
                <strong class="grad-text">{{ item.value }}</strong>
                <span>{{ item.label }}</span>
                <progress class="meter" :value="item.value" max="5" :aria-label="item.label"></progress>
              </div>
            </div>
          </div>

          <div v-if="pros.length || cons.length" class="verdicts">
            <div v-if="pros.length" class="panel reveal">
              <h3>Понравилось</h3>
              <ul><li v-for="(pro, i) in pros" :key="i">{{ pro }}</li></ul>
            </div>
            <div v-if="cons.length" class="panel is-cons reveal">
              <h3>Не понравилось</h3>
              <ul><li v-for="(con, i) in cons" :key="i">{{ con }}</li></ul>
            </div>
          </div>
        </div>
      </section>

      <section v-if="photos.length" id="photos" class="section">
        <div class="wrap">
          <p class="eyebrow reveal">{{ photos.length }} {{ pluralize(photos.length, ['снимок', 'снимка', 'снимков']) }}</p>
          <h2 class="section-title reveal">Фото <span class="grad-text">на память</span></h2>
          <ArtMasonry :items="visibleTiles" @open="openPhoto" />
          <div v-if="photos.length > visibleTiles.length" class="more">
            <button type="button" class="btn btn-primary" @click="allPhotos = true">Показать все фото · {{ photos.length }}</button>
          </div>
        </div>
      </section>

      <section class="section">
        <div class="wrap about">
          <div>
            <p class="eyebrow reveal">Событие</p>
            <h2 class="section-title reveal">О <span class="grad-text">мероприятии</span></h2>
            <div v-if="event.description" class="prose reveal" v-html="sanitizedDescription"></div>
            <p v-else class="prose reveal">Описание пока не добавлено.</p>
          </div>
          <aside class="panel reveal">
            <dl class="passport">
              <div v-for="fact in facts" :key="fact.label"><dt>{{ fact.label }}</dt><dd>{{ fact.value }}</dd></div>
            </dl>
            <div v-if="eventFeatures.length" class="tag-row">
              <span v-for="feature in eventFeatures" :key="feature" class="tag">{{ feature }}</span>
            </div>
          </aside>
        </div>
      </section>

      <section v-if="showPurchases" class="section">
        <div class="wrap">
          <p class="eyebrow reveal">Добыча</p>
          <div class="section-head">
            <h2 class="section-title reveal">Что я <span class="grad-text">купил</span></h2>
            <b v-if="purchases.length" class="total reveal">{{ formatMoney(totalSpent) }}</b>
          </div>
          <p v-if="event.purchases_summary" class="prose reveal">{{ event.purchases_summary }}</p>
          <div v-if="purchases.length" class="loot">
            <div v-for="purchase in purchases" :key="purchase.id" class="reveal">
              <div class="loot-card panel">
                <img v-if="purchase.image_url" :src="purchase.image_url" alt="" loading="lazy">
                <div>
                  <b>{{ purchase.item_name }}</b>
                  <p>{{ [formatMoney(purchase.price), purchase.purchased_at && formatPurchaseDate(purchase.purchased_at)].filter(Boolean).join(' · ') }}</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </template>

    <StoryLightbox ref="lightbox" />
  </div>
</template>

<script setup>
import '@/components/story/story.css'
import '@/components/story/page.css'
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import PageHero from '@/components/story/PageHero.vue'
import ArtMasonry from '@/components/ui/ArtMasonry.vue'
import StoryLightbox from '@/components/ui/StoryLightbox.vue'
import { scrollToId, useReveal } from '@/composables/useStoryPage'
import { furryApi } from '@/api'
import { ROLE_STATUSES } from '@/composables/useEventForm.js'
import { getAdminSession } from '@/utils/adminAuth.js'
import {
  ATTENDANCE, EVENT_TYPES, buildIcs, countdownLabel, daysUntil, eventDates, eventYear, isReviewMissing, isUpcoming,
  overallRating, parseAttendance, ratingCategoriesFor, safeHttpUrl
} from '@/utils/eventUtils.js'
import { sanitizeHtml, stripHtml } from '@/utils/html'
import { SITE_ORIGIN, updateMetaTags } from '@/utils/meta'
import { pluralize } from '@/utils/format.js'

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

const PHOTO_PREVIEW = 16
const route = useRoute()
const event = ref(null)
const links = ref([])
const photos = ref([])
const purchases = ref([])
const loading = ref(true)
const error = ref('')
const isAdmin = ref(false)

const root = ref(null)
const { ready, observeReveals } = useReveal(root)
watch(event, observeReveals)
const lightbox = ref(null)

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

const photoTiles = computed(() => photos.value.map((photo, i) => ({
  src: photo.thumbnail_url || photo.image_url,
  title: photo.caption || `Фото ${i + 1}`
})))
// Сначала только часть: сотня снимков уводит описание слишком далеко вниз
const allPhotos = ref(false)
const visibleTiles = computed(() => (allPhotos.value ? photoTiles.value : photoTiles.value.slice(0, PHOTO_PREVIEW)))
const stripImages = computed(() => photoTiles.value.slice(0, 18).map(tile => tile.src))
const openPhoto = (index) => lightbox.value?.open(
  photos.value.map(photo => ({ src: photo.image_url, title: event.value.name, sub: photo.caption || '' })), index)

const heroStats = computed(() => [
  rating.value && { value: rating.value.toFixed(1), label: 'моя оценка из 5' },
  event.value?.attendees_count && { value: `${event.value.attendees_count}+`, label: 'участников' },
  photos.value.length && { value: photos.value.length, label: 'фото' }
].filter(Boolean))

const facts = computed(() => [
  { label: 'Даты', value: dates.value },
  { label: 'Город', value: event.value?.city },
  { label: 'Площадка', value: event.value?.location },
  { label: 'Тип', value: typeName.value },
  { label: 'Участников', value: event.value?.attendees_count },
  { label: 'Ожидалось', value: event.value?.expected_visitors },
  { label: 'Моя роль', value: roleLabels.value.join(', ') }
].filter(fact => fact.value))

// Номер запроса: ответ для прежнего slug не должен перезаписать новый
let latest = 0

async function load(slugOrId) {
  const id = ++latest
  loading.value = true
  error.value = ''
  event.value = null
  allPhotos.value = false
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

const path = route.name
watch(() => route.params.slug, (slug) => { if (route.name === path && slug) load(slug) })

onMounted(() => load(route.params.slug))
onBeforeUnmount(() => { latest++ })
</script>

<style scoped>
.state-box { min-height: 60vh; align-content: center; }
.back { display: inline-block; margin-bottom: 1rem; color: var(--text-muted); font-weight: 700; text-decoration: none; }
.back:hover { color: var(--accent-orange); }

.frame { position: relative; max-width: 560px; margin: 1.5rem auto; }
.frame-art { position: relative; aspect-ratio: 4 / 3; overflow: hidden; border: 7px solid #f4efe8; border-radius: var(--radius-lg); box-shadow: 0 40px 90px rgb(0 0 0 / 0.6); transform: rotate(2deg); transition: transform 0.6s var(--ease-out); }
.frame:hover .frame-art { transform: rotate(0); }
.frame-tag { position: absolute; left: -8px; bottom: -14px; padding: 0.5rem 1.1rem; border-radius: var(--radius-pill); background: #3ddc97; color: #101010; font-weight: 800; transform: rotate(-4deg); box-shadow: 0 10px 24px rgb(0 0 0 / 0.4); }

.quote { max-width: 52rem; margin: 0 auto 3rem; font-size: clamp(1.15rem, 2.2vw, 1.6rem); font-weight: 600; line-height: 1.6; text-align: center; white-space: pre-line; overflow-wrap: anywhere; }
.quote::before { content: '“'; display: block; font-family: Georgia, serif; font-size: 6rem; line-height: 0.6; color: var(--accent-orange); }
.scores { display: grid; grid-template-columns: repeat(auto-fit, minmax(10rem, 1fr)); gap: 1rem; }
.score-card { display: grid; justify-items: center; gap: 0.35rem; height: 100%; text-align: center; }
.score-card strong { font-size: 3.2rem; font-weight: 900; line-height: 1.1; }
.score-card span { color: var(--text-muted); font-weight: 700; font-size: 0.9rem; }
.verdicts { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 20rem), 1fr)); gap: 1.25rem; margin-top: 1.25rem; }
.verdicts h3 { margin: 0 0 0.9rem; color: var(--accent-green); }
.verdicts ul { display: grid; gap: 0.5rem; margin: 0; padding: 0; list-style: none; }
.verdicts li { padding: 0.65rem 1rem; border-radius: 14px; background: rgb(var(--accent-green-rgb) / 0.12); }
.verdicts .is-cons h3 { color: var(--danger); }
.verdicts .is-cons li { background: rgb(var(--danger-rgb) / 0.14); }

.about { display: grid; grid-template-columns: minmax(0, 1.35fr) minmax(0, 1fr); gap: clamp(2rem, 5vw, 4rem); align-items: start; }
.prose { max-width: 70ch; font-size: 1.1rem; line-height: 1.8; color: rgb(var(--white-rgb) / 0.82); white-space: pre-line; overflow-wrap: anywhere; }
.passport { margin: 0; }
.passport > div { display: flex; justify-content: space-between; gap: 1.5rem; padding: 0.75rem 0; border-top: 1px dashed var(--border-color-strong); }
.passport > div:first-child { border-top: 0; }
.passport dt { color: var(--text-muted); }
.passport dd { margin: 0; font-weight: 700; text-align: right; overflow-wrap: anywhere; }
.tag-row { margin-top: 0.75rem; }
.more { display: flex; justify-content: center; margin-top: 1rem; }

.total { font-size: 2rem; font-weight: 900; }
.loot { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 18rem), 1fr)); gap: 1rem; }
.loot-card { display: flex; align-items: center; gap: 1rem; height: 100%; padding: 1rem; }
.loot-card img { width: 4.5rem; height: 4.5rem; flex: none; object-fit: cover; border-radius: 14px; }
.loot-card p { margin: 0; color: var(--text-muted); font-size: 0.88rem; }

@media (max-width: 960px) {
  .about { grid-template-columns: minmax(0, 1fr); }
}
</style>
