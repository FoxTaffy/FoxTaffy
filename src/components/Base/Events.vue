<template>
  <!-- Мероприятия -->
  <div class="section events-section" id="events">
    <h2 class="section-title">Мероприятия</h2>
    <p class="section-description">События, которые я посетил и планирую посетить.</p>

    <!-- Скелетон: повторяет структуру карточки, чтобы ничего не прыгало после загрузки -->
    <div v-if="loading" class="events-grid" aria-busy="true" aria-live="polite">
      <div v-for="i in 3" :key="'skeleton-' + i" class="ev-card ev-skel" :style="{ '--i': i - 1 }">
        <div class="ev-media">
          <div class="ev-shimmer"></div>
          <div class="ev-skel-chip ev-shimmer"></div>
          <div class="ev-skel-pill ev-shimmer"></div>
        </div>
        <div class="ev-body">
          <div class="ev-skel-line title ev-shimmer"></div>
          <div class="ev-skel-line meta ev-shimmer"></div>
          <div class="ev-skel-line ev-shimmer"></div>
          <div class="ev-skel-line short ev-shimmer"></div>
          <div class="ev-skel-foot ev-shimmer"></div>
        </div>
      </div>
    </div>

    <div v-else-if="error" class="error-state">
      <i class="fas fa-exclamation-triangle"></i>
      <p>{{ error }}</p>
      <button @click="loadData" class="retry-button">
        <i class="fas fa-redo"></i>
        Попробовать снова
      </button>
    </div>

    <!-- Карточки мероприятий -->
    <div v-else class="events-grid" ref="eventsGrid">
      <article
        v-for="(event, index) in mainEvents"
        :key="event.id"
        class="ev-card card-lazy"
        :class="[phaseClass(event), { 'is-locked': isLocked(event), 'card-visible': visibleCards.has('main-' + index) }]"
        :style="{ '--i': index }"
        :data-card-id="'main-' + index"
        :tabindex="isLocked(event) && !isAdminMode ? -1 : 0"
        @click="openEvent(event)"
        @keydown.enter.self="openEvent(event)"
      >
        <!-- Обложка -->
        <div class="ev-media">
          <div class="ev-shimmer"></div>
          <img
            :src="cover(event)"
            :alt="event.name"
            :class="{ loaded: imgLoaded[event.id] }"
            :data-eid="event.id"
            loading="lazy"
            decoding="async"
            @load="onImageLoad(event.id)"
            @error="onImageError($event, event.id)"
          >
          <div class="ev-shade"></div>

          <div class="ev-date">
            <b>{{ dateParts(event.event_date).day }}</b>
            <span>{{ dateParts(event.event_date).month }}</span>
            <small>{{ dateParts(event.event_date).year }}</small>
          </div>

          <div class="ev-status" :class="phaseClass(event)">
            <span class="ev-dot"></span>{{ participationLabel(event) }}
          </div>

          <div v-if="event.attendance_status" class="ev-badges">
            <span
              v-for="status in statuses(event)"
              :key="status"
              class="ev-badge"
              :class="'status-' + status"
            >
              <i :class="ATTENDANCE[status].icon"></i>{{ ATTENDANCE[status].label }}
            </span>
          </div>
        </div>

        <!-- Контент -->
        <div class="ev-body">
          <h3 class="ev-title">{{ event.name }}</h3>

          <div class="ev-meta">
            <span class="ev-chip"><i class="fas fa-map-marker-alt"></i>{{ location(event) }}</span>
            <span v-if="event.attendees_count" class="ev-chip"><i class="fas fa-users"></i>{{ event.attendees_count }}+</span>
          </div>

          <p class="ev-desc">{{ description(event) }}</p>

          <div v-if="event.con_features && event.con_features.length > 0" class="ev-tags">
            <span
              v-for="feature in event.con_features.slice(0, 2)"
              :key="feature.id"
              class="ev-tag"
              :title="feature.title"
            >{{ feature.title }}</span>
            <span v-if="event.con_features.length > 2" class="ev-tag is-more">+{{ event.con_features.length - 2 }}</span>
          </div>

          <!-- Низ карточки -->
          <div class="ev-foot">
            <template v-if="isUpcoming(event)">
              <div class="ev-count">
                <span class="ev-count-text">
                  <i class="fas fa-clock"></i><template v-if="daysUntil(event) > 0">через <b>{{ timeLeft(event) }}</b></template><b v-else>идёт сейчас</b>
                </span>
                <span class="ev-bar"><span class="ev-bar-fill" :style="{ width: countdownProgress(event) + '%' }"></span></span>
              </div>
            </template>

            <template v-else>
              <div class="ev-done">
                <span v-if="overallRating(event) > 0" class="ev-rating">
                  <StarRating :rating="overallRating(event)" size="small" :show-value="false" />
                </span>

                <span v-if="event.photoPreviews && event.photoPreviews.length > 0" class="ev-stack">
                  <span
                    v-for="photo in event.photoPreviews.slice(0, 3)"
                    :key="photo.id"
                    class="ev-thumb"
                  ><img :src="photo.thumbnail_url || photo.image_url" :alt="photo.caption || 'Фото'" loading="lazy" decoding="async"></span>
                  <span v-if="event.photos_count > 3" class="ev-thumb is-more">+{{ event.photos_count - 3 }}</span>
                </span>
                <span v-else-if="event.photos_count" class="ev-photos">
                  <i class="fas fa-images"></i>{{ event.photos_count }} {{ photosWord(event.photos_count) }}
                </span>

                <span v-if="!hasReview(event)" class="ev-note">Обзор ещё не написан</span>
              </div>
            </template>

            <span v-if="isLocked(event)" class="ev-go is-locked"><i class="fas fa-lock"></i></span>
            <span v-else class="ev-go"><i class="fas fa-arrow-right"></i></span>
          </div>
        </div>
      </article>

      <!-- Карточка «Показать ещё» -->
      <article
        v-if="thirdEvent"
        class="ev-card ev-more card-lazy"
        :class="{ 'card-visible': visibleCards.has('more') }"
        :style="{ '--i': mainEvents.length }"
        data-card-id="more"
        tabindex="0"
        @click="showAllEvents"
        @keydown.enter.self="showAllEvents"
      >
        <div class="ev-media">
          <div class="ev-shimmer"></div>
          <img
            :src="cover(thirdEvent)"
            alt=""
            :class="{ loaded: imgLoaded[thirdEvent.id] }"
            :data-eid="thirdEvent.id"
            loading="lazy"
            decoding="async"
            @load="onImageLoad(thirdEvent.id)"
            @error="onImageError($event, thirdEvent.id)"
          >
          <div class="ev-shade"></div>
        </div>

        <div class="ev-body ev-body-ghost" aria-hidden="true">
          <h3 class="ev-title">{{ thirdEvent.name }}</h3>
          <div class="ev-meta">
            <span class="ev-chip"><i class="fas fa-map-marker-alt"></i>{{ location(thirdEvent) }}</span>
          </div>
          <p class="ev-desc">{{ description(thirdEvent) }}</p>
        </div>

        <div class="ev-more-cta">
          <span class="ev-more-icon"><i class="fas fa-calendar-week"></i></span>
          <h4>Показать ещё</h4>
          <p>{{ stats.total }}+ мероприятий</p>
          <div class="ev-more-stats">
            <span>{{ stats.completed }} посещено</span>
            <span class="ev-sep"></span>
            <span>{{ stats.upcoming }} планируется</span>
          </div>
        </div>
      </article>
    </div>
  </div>
</template>

<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { furryApi } from '@/api'
import {
  ATTENDANCE, countdownProgress, dateParts, daysUntil, eventDescription, eventImage, isReviewMissing,
  isUpcoming, overallRating, parseAttendance, participationLabel
} from '@/utils/eventUtils.js'
import { pluralize } from '@/utils/format.js'
import { getAdminSession } from '@/utils/adminAuth.js'
import StarRating from '@/components/ui/StarRating.vue'

const router = useRouter()
const loading = ref(true)
const error = ref(null)
const events = ref([])
const isAdminMode = ref(false)

const stats = computed(() => {
  const upcoming = events.value.filter(isUpcoming).length
  return { total: events.value.length, upcoming, completed: events.value.length - upcoming }
})

// Две основные карточки: ближайшее предстоящее и последнее прошедшее, при нехватке — следующие по очереди
const mainEvents = computed(() => {
  const byDate = (a, b) => new Date(a.event_date) - new Date(b.event_date)
  const [next, ...laterOnes] = events.value.filter(isUpcoming).sort(byDate)
  const [last, ...earlier] = events.value.filter(event => !isUpcoming(event)).sort((a, b) => byDate(b, a))
  return [next, last, ...laterOnes, ...earlier].filter(Boolean).slice(0, 2)
})
// Размытая карточка «Показать ещё»
const thirdEvent = computed(() => events.value.find(event => !mainEvents.value.some(main => main.id === event.id)) || null)

async function withPhotoPreviews(list) {
  if (!list.length) return list
  const photos = await furryApi.getPhotosForEvents(list.map(event => event.id), 5)
  return list.map(event => ({ ...event, photoPreviews: photos.filter(photo => photo.con_id === event.id).slice(0, 5) }))
}

async function loadData() {
  loading.value = true
  error.value = null
  try {
    const list = await furryApi.getEvents({ status: 'all', limit: 0, sort: 'date_desc' })
    // Без превью фотографий блок всё равно показывается
    events.value = await withPhotoPreviews(list).catch(reason => {
      console.warn('Не удалось загрузить превью фотографий:', reason)
      return list
    })
    if (!list.length) error.value = 'Мероприятия пока не добавлены'
  } catch (reason) {
    console.error('Ошибка загрузки мероприятий:', reason)
    error.value = 'Не удалось загрузить мероприятия'
  } finally {
    loading.value = false
    await nextTick()
    revealCards()
  }
}

// ── Содержимое карточек ──
// Предстоящие не блокируются: обзора у них ещё не может быть
const hasReview = (event) => !isReviewMissing(event)
const isLocked = (event) => !hasReview(event) && !isUpcoming(event)
const phaseClass = (event) => (isUpcoming(event) ? 'upcoming' : 'completed')
const location = (event) => event.city || event.location || 'Место уточняется'
const description = (event) => eventDescription(event, 120)
const statuses = (event) => parseAttendance(event.attendance_status).slice(0, 2)
const timeLeft = (event) => {
  const days = daysUntil(event)
  return `${days} ${pluralize(days, ['день', 'дня', 'дней'])}`
}
const photosWord = (count) => pluralize(count, ['фотография', 'фотографии', 'фотографий'])

// ── Обложки ──
const placeholder = (label, background, color) =>
  `data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='400' height='250'%3E%3Crect width='400' height='250' fill='%23${background}'/%3E%3Ctext x='50%25' y='50%25' dominant-baseline='middle' text-anchor='middle' font-family='Arial, sans-serif' font-size='24' fill='%23${color}'%3E${encodeURIComponent(label)}%3C/text%3E%3C/svg%3E`

// Баннер (meta_image) только на странице мероприятия, здесь — логотип
const cover = (event) =>
  eventImage(event) || placeholder(event.name?.slice(0, 8) || 'Event', isUpcoming(event) ? '4caf50' : 'ff7b25', 'ffffff')

const imgLoaded = ref({})
const onImageLoad = (id) => { imgLoaded.value[id] = true }
// Один раз подменяем битую картинку заглушкой; её load снимет шиммер
function onImageError(e, id) {
  if (e.target.dataset.failed) return onImageLoad(id)
  e.target.dataset.failed = '1'
  e.target.src = placeholder('Event', '2a2a2a', 'ff7b25')
}

// ── Переходы ──
const showAllEvents = () => router.push('/events')
function openEvent(event) {
  // Прошедшее без обзора открывает только администратор
  if (!isAdminMode.value && isLocked(event)) return
  router.push(`/events/${event.slug || event.id}`)
}

// ── Появление карточек при прокрутке ──
const eventsGrid = ref(null)
const visibleCards = ref(new Set())
let observer = null

function revealCards() {
  observer?.disconnect()
  visibleCards.value = new Set()
  const grid = eventsGrid.value
  if (!grid) return

  observer = new IntersectionObserver(entries => entries.forEach(entry => {
    if (!entry.isIntersecting) return
    visibleCards.value.add(entry.target.dataset.cardId)
    observer.unobserve(entry.target)
  }), { rootMargin: '0px 0px -40px 0px', threshold: 0.08 })

  // Картинки из кэша могут догрузиться до подписки на load
  grid.querySelectorAll('img[data-eid]').forEach(img => {
    if (img.complete && img.naturalWidth > 0) onImageLoad(img.dataset.eid)
  })
  grid.querySelectorAll('.card-lazy').forEach(card => observer.observe(card))
}

onMounted(() => {
  getAdminSession().then(value => { isAdminMode.value = value })
  loadData()
})
onBeforeUnmount(() => observer?.disconnect())
</script>

<style scoped>
/* ===== ОСНОВА ===== */
.section-description {
  color: var(--text-muted);
  margin-bottom: 2rem;
  text-align: left;
  font-size: 1rem;
  line-height: 1.6;
}

.error-state {
  text-align: center;
  padding: 3rem 1rem;
  color: var(--text-muted);
}

.retry-button {
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
  padding: 0.75rem 1.5rem;
  background: var(--accent-orange);
  color: white;
  border: none;
  border-radius: 0.75rem;
  cursor: pointer;
  font-weight: 600;
  font-size: 0.9rem;
  transition: transform 0.3s ease, box-shadow 0.3s ease, background 0.3s ease;
  margin-top: 1rem;
}

.retry-button:hover {
  background: #e6691f;
  transform: translateY(-2px);
  box-shadow: 0 6px 20px rgb(var(--accent-orange-rgb) / 0.3);
}

/* ===== СЕТКА: 3 В РЯД ===== */
.events-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 1.1rem;
}

/* ===== КАРТОЧКА ===== */
.ev-card {
  --ev-accent: var(--accent-orange);
  --ev-accent-rgb: var(--accent-orange-rgb);
  position: relative;
  display: flex;
  flex-direction: column;
  min-width: 0;
  overflow: hidden;
  cursor: pointer;
  border-radius: 1.1rem;
  border: 1px solid rgb(var(--white-rgb) / 0.1);
  background:
    radial-gradient(120% 60% at 0% 0%, rgb(var(--ev-accent-rgb) / 0.12), transparent 60%),
    linear-gradient(180deg, rgb(var(--white-rgb) / 0.07), rgb(var(--white-rgb) / 0.03));
  box-shadow: 0 6px 18px rgb(0 0 0 / 0.18);
  transition: transform 0.35s cubic-bezier(0.22, 1, 0.36, 1), box-shadow 0.35s ease, border-color 0.35s ease;
}

.ev-card.upcoming {
  --ev-accent: var(--accent-green);
  --ev-accent-rgb: var(--accent-green-rgb);
}

.ev-card:hover,
.ev-card:focus-visible {
  transform: translateY(-4px);
  border-color: rgb(var(--ev-accent-rgb) / 0.45);
  box-shadow: 0 16px 34px rgb(0 0 0 / 0.28), 0 0 0 1px rgb(var(--ev-accent-rgb) / 0.15), 0 10px 40px -12px rgb(var(--ev-accent-rgb) / 0.45);
  outline: none;
}

.ev-card.is-locked {
  --ev-accent: #8d8d93;
  --ev-accent-rgb: 141 141 147;
  cursor: not-allowed;
}

.ev-card.is-locked:hover {
  transform: none;
  box-shadow: 0 6px 18px rgb(0 0 0 / 0.18);
  border-color: rgb(var(--white-rgb) / 0.1);
}

.ev-card.is-locked .ev-media img {
  filter: grayscale(0.85) brightness(0.85);
}

/* ===== ОБЛОЖКА ===== */
.ev-media {
  position: relative;
  height: 140px;
  flex-shrink: 0;
  overflow: hidden;
  background: rgb(var(--white-rgb) / 0.05);
}

/* Цветная линия-акцент по нижней кромке обложки */
.ev-media::after {
  content: '';
  position: absolute;
  inset: auto 0 0 0;
  height: 2px;
  background: linear-gradient(90deg, var(--ev-accent), transparent 85%);
  z-index: 3;
}

.ev-media img {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
  opacity: 0;
  transform: scale(1.08);
  filter: blur(10px);
  transition: opacity 0.6s ease, transform 0.9s cubic-bezier(0.22, 1, 0.36, 1), filter 0.6s ease;
}

/* Плавная прогрузка: из размытия в чёткую картинку */
.ev-media img.loaded {
  opacity: 1;
  transform: scale(1);
  filter: none;
}

.ev-card:hover .ev-media img.loaded {
  transform: scale(1.06);
}

.ev-card.is-locked .ev-media img.loaded {
  filter: grayscale(0.85) brightness(0.85);
}

.ev-shade {
  position: absolute;
  inset: 0;
  background:
    linear-gradient(180deg, rgb(0 0 0 / 0.35) 0%, transparent 38%, rgb(10 10 14 / 0.78) 100%);
  z-index: 1;
  pointer-events: none;
}

/* Дата */
.ev-date {
  position: absolute;
  top: 0.6rem;
  left: 0.6rem;
  z-index: 2;
  display: grid;
  justify-items: center;
  min-width: 2.6rem;
  padding: 0.3rem 0.45rem;
  border-radius: 0.65rem;
  color: white;
  line-height: 1;
  background: rgb(14 14 18 / 0.6);
  border: 1px solid rgb(var(--white-rgb) / 0.18);
  backdrop-filter: blur(12px);
}

.ev-date b {
  font-size: 1.15rem;
  font-weight: 800;
}

.ev-date span {
  margin-top: 0.12rem;
  font-size: 0.68rem;
  font-weight: 700;
  letter-spacing: 0.08em;
  color: var(--ev-accent);
}

.ev-date small {
  margin-top: 0.1rem;
  font-size: 0.65rem;
  color: rgb(var(--white-rgb) / 0.7);
}

/* Статус */
.ev-status {
  position: absolute;
  top: 0.6rem;
  right: 0.6rem;
  z-index: 2;
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
  padding: 0.22rem 0.6rem;
  border-radius: 999px;
  font-size: 0.7rem;
  font-weight: 700;
  letter-spacing: 0.03em;
  text-transform: uppercase;
  white-space: nowrap;
  color: white;
  background: rgb(14 14 18 / 0.6);
  border: 1px solid rgb(var(--ev-accent-rgb) / 0.55);
  backdrop-filter: blur(12px);
}

.ev-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: var(--ev-accent);
  box-shadow: 0 0 8px var(--ev-accent);
}

.ev-status.upcoming .ev-dot {
  animation: ev-pulse 1.8s ease-in-out infinite;
}

@keyframes ev-pulse {
  0%, 100% { transform: scale(1); opacity: 1; }
  50%      { transform: scale(1.7); opacity: 0.45; }
}

/* Статусы участия */
.ev-badges {
  position: absolute;
  left: 0.6rem;
  right: 0.6rem;
  bottom: 0.55rem;
  z-index: 2;
  display: flex;
  flex-wrap: wrap;
  gap: 0.3rem;
}

.ev-badge {
  display: inline-flex;
  align-items: center;
  gap: 0.28rem;
  padding: 0.15rem 0.5rem;
  border-radius: 999px;
  font-size: 0.7rem;
  font-weight: 600;
  color: white;
  white-space: nowrap;
  background: rgb(14 14 18 / 0.62);
  border: 1px solid rgb(var(--white-rgb) / 0.16);
  backdrop-filter: blur(10px);
}

.ev-badge i { font-size: 0.68rem; color: var(--accent-gold, #ffc107); }
.ev-badge.status-vip i,
.ev-badge.status-sponsor i { color: var(--accent-orange); }
.ev-badge.status-registered i,
.ev-badge.status-attended i,
.ev-badge.status-ticket_purchased i { color: var(--accent-green); }

/* ===== ТЕЛО ===== */
.ev-body {
  flex: 1;
  display: flex;
  flex-direction: column;
  padding: 0.85rem 0.95rem 0.9rem;
}

.ev-title {
  margin: 0 0 0.45rem;
  font-size: 1.02rem;
  font-weight: 700;
  line-height: 1.3;
  color: var(--text-light);
  display: -webkit-box;
  -webkit-line-clamp: 2;
  line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.ev-meta {
  display: flex;
  flex-wrap: wrap;
  gap: 0.35rem;
  margin-bottom: 0.55rem;
}

.ev-chip {
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
  max-width: 100%;
  padding: 0.14rem 0.55rem;
  border-radius: 999px;
  font-size: 0.78rem;
  color: var(--text-muted);
  background: rgb(var(--white-rgb) / 0.06);
  border: 1px solid rgb(var(--white-rgb) / 0.08);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.ev-chip i {
  font-size: 0.66rem;
  color: var(--ev-accent);
}

.ev-desc {
  margin: 0 0 0.65rem;
  font-size: 0.8rem;
  line-height: 1.45;
  color: rgb(var(--white-rgb) / 0.78);
  display: -webkit-box;
  -webkit-line-clamp: 2;
  line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.ev-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 0.3rem;
  margin-bottom: 0.7rem;
}

.ev-tag {
  max-width: 8rem;
  padding: 0.1rem 0.5rem;
  border-radius: 6px;
  font-size: 0.66rem;
  color: var(--ev-accent);
  background: rgb(var(--ev-accent-rgb) / 0.12);
  border: 1px solid rgb(var(--ev-accent-rgb) / 0.25);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.ev-tag.is-more {
  color: rgb(var(--white-rgb) / 0.7);
  background: rgb(var(--white-rgb) / 0.07);
  border-color: rgb(var(--white-rgb) / 0.14);
}

/* ===== НИЗ КАРТОЧКИ ===== */
.ev-foot {
  display: flex;
  align-items: center;
  gap: 0.6rem;
  margin-top: auto;
  padding-top: 0.7rem;
  border-top: 1px solid rgb(var(--white-rgb) / 0.08);
}

.ev-count {
  flex: 1;
  min-width: 0;
  display: grid;
  gap: 0.4rem;
}

.ev-count-text {
  display: flex;
  align-items: center;
  gap: 0.35rem;
  font-size: 0.8rem;
  color: var(--text-muted);
}

.ev-count-text i { color: var(--accent-green); font-size: 0.7rem; }
.ev-count-text b { color: var(--text-light); font-weight: 700; }

.ev-bar {
  display: block;
  height: 4px;
  border-radius: 999px;
  overflow: hidden;
  background: rgb(var(--white-rgb) / 0.1);
}

.ev-bar-fill {
  display: block;
  height: 100%;
  border-radius: inherit;
  background: linear-gradient(90deg, var(--accent-green), var(--accent-orange));
  transition: width 0.9s cubic-bezier(0.22, 1, 0.36, 1);
}

.ev-done {
  flex: 1;
  min-width: 0;
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 0.35rem 0.7rem;
}

.ev-rating {
  display: inline-flex;
}

.ev-stack {
  display: inline-flex;
  align-items: center;
}

.ev-thumb {
  position: relative;
  display: grid;
  place-items: center;
  width: 26px;
  height: 26px;
  margin-left: -8px;
  border-radius: 50%;
  overflow: hidden;
  background: #2a2a30;
  border: 2px solid #1d1d22;
  transition: transform 0.3s ease, margin 0.3s ease;
}

.ev-thumb:first-child { margin-left: 0; }

.ev-thumb img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.ev-thumb.is-more {
  font-size: 0.68rem;
  font-weight: 700;
  color: var(--ev-accent);
  background: rgb(var(--ev-accent-rgb) / 0.18);
}

.ev-card:hover .ev-thumb { margin-left: -4px; }
.ev-card:hover .ev-thumb:first-child { margin-left: 0; }

.ev-photos,
.ev-note {
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
  font-size: 0.72rem;
  color: var(--text-muted);
}

.ev-photos i { color: var(--ev-accent); }
.ev-note { font-style: italic; }

/* Круглая кнопка-стрелка */
.ev-go {
  flex-shrink: 0;
  display: grid;
  place-items: center;
  width: 30px;
  height: 30px;
  border-radius: 50%;
  font-size: 0.75rem;
  color: var(--ev-accent);
  background: rgb(var(--ev-accent-rgb) / 0.14);
  border: 1px solid rgb(var(--ev-accent-rgb) / 0.35);
  transition: transform 0.35s cubic-bezier(0.22, 1, 0.36, 1), background 0.3s ease, color 0.3s ease;
}

.ev-card:hover .ev-go:not(.is-locked) {
  transform: translateX(3px);
  color: #fff;
  background: var(--ev-accent);
}

/* ===== «ПОКАЗАТЬ ЕЩЁ» ===== */
.ev-more .ev-media img.loaded { filter: blur(3px) brightness(0.7); }
.ev-more:hover .ev-media img.loaded { transform: scale(1.1); }
.ev-body-ghost { filter: blur(2.5px); opacity: 0.55; }

.ev-more-cta {
  position: absolute;
  inset: 0;
  z-index: 4;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 0.2rem;
  padding: 1rem;
  text-align: center;
  background: radial-gradient(80% 70% at 50% 50%, rgb(10 10 14 / 0.55), rgb(10 10 14 / 0.8));
  backdrop-filter: blur(6px);
  transition: background 0.35s ease;
}

.ev-more:hover .ev-more-cta {
  background: radial-gradient(80% 70% at 50% 50%, rgb(var(--ev-accent-rgb) / 0.2), rgb(10 10 14 / 0.75));
}

.ev-more-icon {
  display: grid;
  place-items: center;
  width: 42px;
  height: 42px;
  margin-bottom: 0.45rem;
  border-radius: 50%;
  font-size: 1.1rem;
  color: white;
  background: linear-gradient(135deg, var(--accent-orange), var(--accent-green));
  box-shadow: 0 6px 20px rgb(var(--accent-orange-rgb) / 0.35);
  transition: transform 0.4s cubic-bezier(0.22, 1, 0.36, 1);
}

.ev-more:hover .ev-more-icon { transform: scale(1.1) rotate(-6deg); }

.ev-more-cta h4 {
  margin: 0;
  font-size: 1.05rem;
  font-weight: 700;
  color: white;
}

.ev-more-cta p {
  margin: 0;
  font-size: 0.8rem;
  color: rgb(var(--white-rgb) / 0.85);
}

.ev-more-stats {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: center;
  gap: 0.3rem 0.5rem;
  margin-top: 0.4rem;
  font-size: 0.78rem;
  color: rgb(var(--white-rgb) / 0.75);
}

.ev-sep {
  width: 3px;
  height: 3px;
  border-radius: 50%;
  background: currentColor;
  opacity: 0.6;
}

/* ===== ПРОГРУЗКА: ПОЯВЛЕНИЕ КАРТОЧЕК ===== */
.card-lazy {
  opacity: 0;
  transform: translateY(28px) scale(0.97);
}

.card-lazy.card-visible {
  animation: ev-enter 0.7s cubic-bezier(0.22, 1, 0.36, 1) both;
  animation-delay: calc(var(--i, 0) * 110ms);
}

@keyframes ev-enter {
  from { opacity: 0; transform: translateY(28px) scale(0.97); }
  to   { opacity: 1; transform: translateY(0) scale(1); }
}

/* ===== ПРОГРУЗКА: СКЕЛЕТОН ===== */
.ev-skel {
  cursor: default;
  pointer-events: none;
  animation: ev-skel-in 0.5s ease both;
  animation-delay: calc(var(--i, 0) * 90ms);
}

@keyframes ev-skel-in {
  from { opacity: 0; transform: translateY(16px); }
  to   { opacity: 1; transform: translateY(0); }
}

/* Шиммер: блик бежит по заглушке (и по обложке, пока грузится картинка) */
.ev-shimmer {
  position: absolute;
  inset: 0;
  background: linear-gradient(
    100deg,
    rgb(var(--white-rgb) / 0.04) 20%,
    rgb(var(--white-rgb) / 0.13) 50%,
    rgb(var(--white-rgb) / 0.04) 80%
  );
  background-size: 220% 100%;
  animation: ev-shimmer 1.5s ease-in-out infinite;
}

@keyframes ev-shimmer {
  from { background-position: 120% 0; }
  to   { background-position: -120% 0; }
}

.ev-skel-chip,
.ev-skel-pill {
  position: absolute;
  inset: auto;
  top: 0.6rem;
  border-radius: 0.65rem;
}

.ev-skel-chip { left: 0.6rem; width: 2.6rem; height: 3rem; }
.ev-skel-pill { right: 0.6rem; width: 5rem; height: 1.3rem; border-radius: 999px; }

.ev-skel-line,
.ev-skel-foot {
  position: relative;
  inset: auto;
  height: 0.8rem;
  margin-bottom: 0.55rem;
  border-radius: 6px;
}

.ev-skel-line.title { width: 70%; height: 1.1rem; margin-bottom: 0.7rem; }
.ev-skel-line.meta  { width: 45%; height: 0.9rem; border-radius: 999px; }
.ev-skel-line.short { width: 60%; }

.ev-skel-foot {
  height: 1.9rem;
  margin: auto 0 0;
  border-radius: 999px;
}

/* ===== АДАПТИВНОСТЬ ===== */
@media (max-width: 900px) {
  .events-grid { gap: 0.7rem; }
  .ev-card { border-radius: 0.95rem; }
  .ev-media { height: 110px; }
  .ev-body { padding: 0.7rem 0.75rem 0.8rem; }
  .ev-title { font-size: 0.92rem; }
  .ev-desc { -webkit-line-clamp: 1; line-clamp: 1; }
  .ev-tags,
  .ev-note,
  .ev-chip:nth-child(n + 2) { display: none; }
  .ev-badge { font-size: 0.66rem; padding: 0.1rem 0.4rem; }
  .ev-status { font-size: 0.66rem; padding: 0.18rem 0.45rem; }
  .ev-thumb { width: 22px; height: 22px; }
}

/* Телефоны: одна карточка в строку */
@media (max-width: 640px) {
  .events-grid { grid-template-columns: minmax(0, 1fr); gap: 0.9rem; }
  .ev-media { height: 160px; }
  .ev-body { padding: 0.85rem 0.95rem 0.9rem; }
  .ev-title { font-size: 1.05rem; }
  .ev-desc { -webkit-line-clamp: 2; line-clamp: 2; }
  .ev-tags { display: flex; }
  .ev-note { display: inline-flex; }
  .ev-chip:nth-child(n + 2) { display: inline-flex; }
  .ev-badge { font-size: 0.7rem; padding: 0.15rem 0.5rem; }
  .ev-status { font-size: 0.7rem; padding: 0.22rem 0.6rem; }
  .ev-thumb { width: 26px; height: 26px; }
}

/* Уважаем «уменьшить анимацию» */
@media (prefers-reduced-motion: reduce) {
  .card-lazy,
  .card-lazy.card-visible { animation: none; opacity: 1; transform: none; }
  .ev-skel,
  .ev-shimmer,
  .ev-status.upcoming .ev-dot { animation: none; }
  .ev-media img { transition: opacity 0.2s ease; transform: none; filter: none; }
  .ev-card,
  .ev-card:hover { transition: none; transform: none; }
}
</style>
