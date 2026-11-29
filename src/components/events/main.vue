<template>
  <div class="showcase">
    <header class="showcase-head">
      <h1>Мероприятия</h1>
      <p>Конвенты, встречи и фестивали, на которых я был и куда собираюсь.</p>
    </header>

    <div class="deck">
      <aside class="deck-side">
        <div v-if="next" class="hero-card is-ok">
          <b>{{ daysUntil(next) > 0 ? daysUntil(next) : '🎉' }}</b>
          <p>{{ daysUntil(next) > 0 ? pluralize(daysUntil(next), ['день', 'дня', 'дней']) + ' до события' : 'Идёт прямо сейчас' }}</p>
          <h2>{{ next.name }}</h2>
          <p>{{ eventDates(next) }}<template v-if="next.city"> · {{ next.city }}</template></p>
          <div class="btn-actions">
            <router-link class="btn" :to="`/events/${next.slug || next.id}`">Подробнее</router-link>
            <button type="button" class="btn" @click="addToCalendar(next)">В календарь</button>
          </div>
        </div>

        <div v-if="stats.total" class="num-grid">
          <div class="num"><b>{{ stats.total }}</b><span>всего</span></div>
          <div class="num"><b>{{ stats.completed }}</b><span>прошло</span></div>
          <div class="num"><b>{{ stats.upcoming }}</b><span>впереди</span></div>
          <div class="num"><b>{{ stats.avgRating ? stats.avgRating.toFixed(1) : '—' }}</b><span>оценка</span></div>
        </div>

        <div class="filter-list" role="group" aria-label="Фильтр мероприятий">
          <button
            v-for="tab in filterTabs"
            :key="tab.key"
            type="button"
            class="filter"
            :class="{ active: state.filter === tab.key }"
            :aria-pressed="state.filter === tab.key"
            @click="state.filter = tab.key"
          >
            <span><i :class="tab.icon"></i>{{ tab.label }}</span><small>{{ tab.count }}</small>
          </button>
        </div>

        <div v-if="years.length > 1" class="year-chips" role="group" aria-label="Фильтр по годам">
          <button
            v-for="item in [...years].reverse()"
            :key="item.year"
            type="button"
            class="filter"
            :class="{ active: state.year === item.year }"
            :aria-pressed="state.year === item.year"
            @click="state.year = state.year === item.year ? null : item.year"
          >{{ item.year }} <small>{{ item.count }}</small></button>
        </div>
      </aside>

      <section class="deck-main">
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

        <div v-if="loading" class="mosaic is-wide" aria-busy="true">
          <div v-for="n in 8" :key="n" class="card skeleton"></div>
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
          <template v-for="group in groups" :key="group.year">
            <div v-if="group.year" class="group-head">
              <h2>{{ group.year }}</h2>
              <span>{{ yearCount(group.year) }}</span>
            </div>
            <div class="mosaic is-wide">
              <EventCard
                v-for="event in group.items"
                :key="event.id"
                :event="event"
                :is-admin="isAdmin"
                @open="openEvent"
                @photos="openPhotos"
              />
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
              class="tab"
              :class="{ active: page === currentPage }"
              :aria-current="page === currentPage ? 'page' : undefined"
              @click="goToPage(page)"
            >{{ page }}</button>
            <button type="button" class="icon-btn" :disabled="currentPage === totalPages" aria-label="Вперёд" @click="goToPage(currentPage + 1)">
              <i class="fas fa-chevron-right"></i>
            </button>
          </nav>
        </template>
      </section>
    </div>

    <Transition name="lightbox">
      <div v-if="lightbox.visible" class="lightbox-overlay" role="dialog" aria-modal="true" :aria-label="galleryTitle" @click.self="closeLightbox">
        <img class="lightbox-image" :src="lightbox.imageUrl" :alt="lightbox.art?.caption || galleryTitle">
        <button type="button" class="lightbox-close" aria-label="Закрыть" @click="closeLightbox"><i class="fas fa-times"></i></button>
        <button v-if="canGoPrevious" type="button" class="icon-btn lightbox-nav prev" aria-label="Предыдущее фото" @click.stop="previousArt"><i class="fas fa-chevron-left"></i></button>
        <button v-if="canGoNext" type="button" class="icon-btn lightbox-nav next" aria-label="Следующее фото" @click.stop="nextArt"><i class="fas fa-chevron-right"></i></button>
        <p class="lightbox-caption">{{ galleryTitle }} · {{ lightbox.currentIndex + 1 }} / {{ galleryPhotos.length }}</p>
      </div>
    </Transition>
  </div>
</template>

<script setup>
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import EventCard from '@/components/events/EventCard.vue'
import { SORTS, useEventsCatalog } from '@/composables/useEventsCatalog.js'
import { useLightbox } from '@/composables/useLightbox.js'
import { furryApi } from '@/api'
import { getAdminSession } from '@/utils/adminAuth.js'
import { buildIcs, daysUntil, eventDates, eventYear, isReviewMissing, isUpcoming } from '@/utils/eventUtils.js'
import { pluralize } from '@/utils/format.js'
import { updateMetaTags } from '@/utils/meta.js'

const router = useRouter()
const {
  state, searchInput, events, loading, error, filtered, pageItems, totalPages, currentPage,
  stats, filterTabs, years, hasActiveFilters, load, reset
} = useEventsCatalog()

const isAdmin = ref(false)

const next = computed(() => events.value.filter(isUpcoming).sort((a, b) => new Date(a.event_date) - new Date(b.event_date))[0])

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
const galleryPhotos = ref([])
const galleryTitle = ref('')
const { lightbox, canGoPrevious, canGoNext, openLightbox, closeLightbox, previousArt, nextArt, handleKeyDown } = useLightbox(galleryPhotos)

function openEvent(event) {
  if (isReviewMissing(event) && !isAdmin.value) return
  router.push(`/events/${event.slug || event.id}`)
}

async function openPhotos(event, index = 0) {
  try {
    const photos = await furryApi.getEventPhotos(event.id)
    if (!photos?.length) return
    galleryPhotos.value = photos
    galleryTitle.value = event.name
    openLightbox(photos[Math.min(index, photos.length - 1)])
  } catch {
    galleryPhotos.value = []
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
  document.querySelector('.deck-main')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
}

let left = false

onMounted(() => {
  window.addEventListener('keydown', handleKeyDown)
  getAdminSession().then(value => { isAdmin.value = !!value }).catch(() => {})
  load().then(() => !left && updateMetaTags({
    title: 'Все мероприятия | FoxTaffy.gay',
    description: `Конвенты и мероприятия, которые посетил Fox Taffy: ${stats.value.total} событий, отчёты и фотографии.`,
    url: 'https://foxtaffy.gay/events'
  }))
})

onBeforeUnmount(() => {
  left = true
  window.removeEventListener('keydown', handleKeyDown)
  closeLightbox()
})
</script>
