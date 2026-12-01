<template>
  <div ref="root" class="story-page show events-page" :class="{ 'is-ready': ready }">
    <PageHero
      word="EVENTS"
      :eyebrow="firstYear ? `Конвенты и встречи · с ${firstYear} года` : 'Конвенты и встречи'"
      title="Мои"
      accent="мероприятия"
      lead="Конвенты, встречи и фестивали, на которых я был и куда собираюсь."
      :stats="heroStats"
      :strip="stripImages"
    >
      <a href="#archive" class="btn btn-primary" @click.prevent="scrollToId('archive')">
        Смотреть все <font-awesome-icon :icon="['fas', 'chevron-down']" />
      </a>
      <a v-if="next" href="#next" class="btn btn-ghost" @click.prevent="scrollToId('next')">Ближайшее</a>

      <template #media>
        <div v-if="posters.length" class="fan">
          <router-link v-for="item in posters" :key="item.id" :to="`/events/${item.slug || item.id}`" class="fan-card" :aria-label="item.name">
            <span class="poster">
              <img :src="eventImage(item)" alt="">
              <img :src="eventImage(item)" :alt="item.name">
            </span>
          </router-link>
        </div>
      </template>
    </PageHero>

    <section v-if="next" id="next" class="section">
      <div class="wrap">
        <p class="eyebrow reveal">Уже скоро</p>
        <h2 class="section-title reveal">Следующая <span class="grad-text">остановка</span></h2>
        <div class="next panel reveal">
          <div class="next-art">
            <div v-if="eventImage(next)" class="poster">
              <img :src="eventImage(next)" alt="">
              <img :src="eventImage(next)" :alt="next.name">
            </div>
            <div v-else class="poster-empty">{{ next.name }}</div>
          </div>
          <div class="next-info">
            <p class="next-count">
              <strong class="grad-text">{{ daysUntil(next) > 0 ? daysUntil(next) : '🎉' }}</strong>
              <span>{{ daysUntil(next) > 0 ? pluralize(daysUntil(next), ['день', 'дня', 'дней']) + ' до события' : 'Идёт прямо сейчас' }}</span>
            </p>
            <h3>{{ next.name }}</h3>
            <p class="next-meta">{{ eventDates(next) }}<template v-if="next.city"> · {{ next.city }}</template></p>
            <div class="next-actions">
              <router-link class="btn btn-primary" :to="`/events/${next.slug || next.id}`">Подробнее</router-link>
              <button type="button" class="btn btn-ghost" @click="addToCalendar(next)">В календарь</button>
            </div>
          </div>
        </div>
      </div>
    </section>

    <section id="archive" class="section">
      <div class="wrap">
        <p class="eyebrow reveal">Афиша</p>
        <h2 class="section-title reveal">Где я был <span class="grad-text">и куда еду</span></h2>

        <div class="chips" role="group" aria-label="Фильтр мероприятий">
          <button
            v-for="tab in filterTabs"
            :key="tab.key"
            type="button"
            class="chip"
            :class="{ active: state.filter === tab.key }"
            :aria-pressed="state.filter === tab.key"
            @click="state.filter = tab.key"
          >
            <span :key="tab.icon"><i :class="tab.icon"></i></span>{{ tab.label }} <small>{{ tab.count }}</small>
          </button>
        </div>
        <div v-if="years.length > 1" class="chips years" role="group" aria-label="Фильтр по годам">
          <button
            v-for="item in [...years].reverse()"
            :key="item.year"
            type="button"
            class="chip"
            :class="{ active: state.year === item.year }"
            :aria-pressed="state.year === item.year"
            @click="state.year = state.year === item.year ? null : item.year"
          >{{ item.year }} <small>{{ item.count }}</small></button>
        </div>

        <div class="toolbar">
          <label class="field">
            <i class="fas fa-search"></i>
            <input v-model="searchInput" type="search" maxlength="80" placeholder="Название, город, площадка…" aria-label="Поиск мероприятий">
          </label>
          <label class="field field-sort">
            <i class="fas fa-sort"></i>
            <select v-model="state.sort" aria-label="Сортировка">
              <option v-for="(sort, key) in SORTS" :key="key" :value="key">{{ sort.label }}</option>
            </select>
          </label>
        </div>

        <div v-if="loading" class="event-grid" aria-busy="true">
          <div v-for="n in 6" :key="n" class="card skeleton"></div>
        </div>

        <div v-else-if="error" class="state-box" role="alert">
          <i class="fas fa-exclamation-triangle"></i>
          <h3>Что-то пошло не так</h3>
          <p>{{ error }}</p>
          <button type="button" class="btn btn-primary" @click="load">Повторить</button>
        </div>

        <div v-else-if="!pageItems.length" class="state-box">
          <i class="fas fa-calendar-times"></i>
          <h3>Ничего не найдено</h3>
          <p>{{ hasActiveFilters ? 'Попробуйте изменить или сбросить фильтры.' : 'Список мероприятий пока пуст.' }}</p>
          <button v-if="hasActiveFilters" type="button" class="btn btn-primary" @click="reset">Сбросить фильтры</button>
        </div>

        <template v-else>
          <template v-for="group in groups" :key="group.year ?? 'all'">
            <div v-if="group.year" class="year-head">
              <h3>{{ group.year }}</h3>
              <span>{{ yearCount(group.year) }}</span>
            </div>
            <div class="event-grid">
              <div v-for="event in group.items" :key="event.id" class="reveal">
                <EventCard :event="event" :is-admin="isAdmin" @open="openEvent" @photos="openPhotos" />
              </div>
            </div>
          </template>

          <nav v-if="totalPages > 1" class="pager" aria-label="Страницы">
            <button type="button" class="icon-btn" :disabled="currentPage === 1" aria-label="Назад" @click="goToPage(currentPage - 1)">
              <i class="fas fa-chevron-left"></i>
            </button>
            <button
              v-for="page in totalPages"
              :key="page"
              type="button"
              class="chip"
              :class="{ active: page === currentPage }"
              :aria-current="page === currentPage ? 'page' : undefined"
              @click="goToPage(page)"
            >{{ page }}</button>
            <button type="button" class="icon-btn" :disabled="currentPage === totalPages" aria-label="Вперёд" @click="goToPage(currentPage + 1)">
              <i class="fas fa-chevron-right"></i>
            </button>
          </nav>
        </template>
      </div>
    </section>

    <StoryLightbox ref="lightbox" />
  </div>
</template>

<script setup>
import '@/components/story/story.css'
import '@/components/story/page.css'
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import EventCard from '@/components/events/EventCard.vue'
import PageHero from '@/components/story/PageHero.vue'
import StoryLightbox from '@/components/ui/StoryLightbox.vue'
import { SORTS, useEventsCatalog } from '@/composables/useEventsCatalog.js'
import { scrollToId, useReveal } from '@/composables/useStoryPage'
import { furryApi } from '@/api'
import { getAdminSession } from '@/utils/adminAuth.js'
import { buildIcs, daysUntil, eventDates, eventImage, eventYear, isReviewMissing, isUpcoming } from '@/utils/eventUtils.js'
import { pluralize } from '@/utils/format.js'
import { updateMetaTags } from '@/utils/meta.js'

const router = useRouter()
const {
  state, searchInput, events, loading, error, filtered, pageItems, totalPages, currentPage,
  stats, filterTabs, years, hasActiveFilters, load, reset
} = useEventsCatalog()

const root = ref(null)
const { ready, observeReveals } = useReveal(root)
// Новые карточки после фильтра или смены страницы тоже должны проявиться
watch(pageItems, observeReveals)

const isAdmin = ref(false)

const next = computed(() => events.value.filter(isUpcoming).sort((a, b) => new Date(a.event_date) - new Date(b.event_date))[0])

const firstYear = computed(() => years.value[0]?.year)
const heroStats = computed(() => {
  const { total, completed, upcoming, avgRating } = stats.value
  if (!total) return []
  return [
    { value: total, label: pluralize(total, ['событие', 'события', 'событий']) },
    { value: completed, label: 'прошло' },
    { value: upcoming, label: 'впереди' },
    { value: avgRating ? avgRating.toFixed(1) : '—', label: 'средняя оценка' }
  ]
})
const posters = computed(() =>
  events.value.filter(eventImage).sort((a, b) => new Date(b.event_date) - new Date(a.event_date)).slice(0, 3))
// В ленте — фото с мероприятий, а пока их нет — афиши
const stripImages = computed(() => {
  const photos = events.value.flatMap(event => (event.photoPreviews ?? []).map(photo => photo.thumbnail_url || photo.image_url))
  return (photos.length ? photos : events.value.map(eventImage).filter(Boolean)).slice(0, 18)
})

// По годам делим только при сортировке по дате: в остальных порядках годы перемешаны
const groups = computed(() => {
  if (!state.sort.startsWith('date')) return [{ year: null, items: pageItems.value }]
  const map = new Map()
  pageItems.value.forEach(event => {
    const year = eventYear(event)
    map.set(year, [...(map.get(year) ?? []), event])
  })
  return [...map].map(([year, items]) => ({ year, items }))
})
const yearCount = (year) => {
  const count = filtered.value.filter(event => eventYear(event) === year).length
  return `${count} ${pluralize(count, ['событие', 'события', 'событий'])}`
}

const lightbox = ref(null)

function openEvent(event) {
  if (isReviewMissing(event) && !isAdmin.value) return
  router.push(`/events/${event.slug || event.id}`)
}

async function openPhotos(event, index = 0) {
  try {
    const photos = await furryApi.getEventPhotos(event.id)
    if (!photos?.length) return
    const slides = photos.map(photo => ({ src: photo.image_url, title: event.name, sub: photo.caption || '' }))
    lightbox.value?.open(slides, Math.min(index, slides.length - 1))
  } catch (err) {
    console.warn('Не удалось открыть фото мероприятия:', err)
  }
}

function addToCalendar(event) {
  const ics = buildIcs(event)
  if (!ics) return
  const url = URL.createObjectURL(new Blob([ics], { type: 'text/calendar;charset=utf-8' }))
  const link = Object.assign(document.createElement('a'), { href: url, download: `${event.slug || event.id}.ics` })
  link.click()
  URL.revokeObjectURL(url)
}

function goToPage(page) {
  state.page = page
  scrollToId('archive')
}

let left = false

onMounted(() => {
  getAdminSession().then(value => { isAdmin.value = !!value }).catch(() => {})
  load().then(() => {
    if (left) return
    observeReveals()
    updateMetaTags({
      title: 'Все мероприятия | FoxTaffy.gay',
      description: `Конвенты и мероприятия, которые посетил Fox Taffy: ${stats.value.total} событий, отчёты и фотографии.`,
      url: 'https://foxtaffy.gay/events'
    })
  })
})

onBeforeUnmount(() => { left = true })
</script>

<style scoped>
.next { display: grid; grid-template-columns: minmax(0, 1.25fr) minmax(0, 1fr); gap: clamp(1.5rem, 4vw, 3rem); align-items: center; }
.next-art { position: relative; aspect-ratio: 16 / 10; overflow: hidden; border-radius: var(--radius-md); }
.next-count { display: flex; align-items: baseline; flex-wrap: wrap; gap: 0 1rem; margin: 0; }
.next-count strong { font-size: clamp(4rem, 9vw, 7rem); font-weight: 900; line-height: 1; }
.next-count span { color: var(--text-muted); font-weight: 700; }
.next-info h3 { margin: 0.5rem 0 0.25rem; font-size: clamp(1.5rem, 3vw, 2.2rem); line-height: 1.15; overflow-wrap: anywhere; }
.next-meta { margin: 0; color: var(--text-muted); }
.next-actions { display: flex; flex-wrap: wrap; gap: 0.75rem; margin-top: 1.5rem; }

.years { margin-top: 0.6rem; }
.toolbar { margin: 1.25rem 0 0; }
.year-head { display: flex; align-items: baseline; gap: 1rem; margin: 3rem 0 1.25rem; }
.year-head h3 { margin: 0; font-size: clamp(3rem, 8vw, 6rem); font-weight: 900; line-height: 0.9; letter-spacing: -0.04em; color: transparent; -webkit-text-stroke: 1.5px rgb(var(--white-rgb) / 0.35); }
.year-head span { color: var(--text-muted); font-weight: 700; }
.event-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 20rem), 1fr)); gap: 1.5rem; margin-top: 1.5rem; }
.year-head + .event-grid { margin-top: 0; }
.event-grid > .reveal { display: grid; min-width: 0; }
.event-grid :deep(.event-tile) { border: 1px solid var(--border-color-strong); border-radius: 24px; background: #1c1b1a; box-shadow: 0 20px 45px rgb(0 0 0 / 0.35); }
.event-grid :deep(.event-info) { padding: 1.1rem 1.25rem; }
.event-grid :deep(.event-info h3) { margin: 0; font-size: 1.3rem; line-height: 1.2; }
.event-grid :deep(.event-foot) { padding: 0 1.25rem 1.1rem; }

@media (max-width: 960px) {
  .next { grid-template-columns: minmax(0, 1fr); }
}
</style>
