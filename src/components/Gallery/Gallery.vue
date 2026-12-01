<template>
  <div ref="root" class="story-page show gallery-page" :class="{ 'is-ready': ready }">
    <PageHero
      word="ART"
      eyebrow="Коллекция артов"
      title="Галерея"
      accent="артов"
      lead="Заказные арты с Fox Taffy от разных художников."
      :stats="heroStats"
      :strip="stripImages"
    >
      <a href="#arts" class="btn btn-primary" @click.prevent="scrollToId('arts')">
        Смотреть арты <font-awesome-icon :icon="['fas', 'chevron-down']" />
      </a>
      <a href="#reference" class="btn btn-ghost" @click.prevent="scrollToId('reference')">Референс</a>

      <template #media>
        <div v-if="showcase.length" class="fan">
          <div v-for="art in showcase.slice(0, 3)" :key="art.id" class="fan-card">
            <img :src="art.thumbnail_url || art.image_url" :alt="art.title || ''">
          </div>
        </div>
      </template>
    </PageHero>

    <section id="arts" class="section">
      <div class="wrap">
        <div class="section-head">
          <div>
            <p class="eyebrow reveal">{{ loading ? 'Загружаем…' : countLabel }}</p>
            <h2 class="section-title reveal">Все <span class="grad-text">работы</span></h2>
          </div>
          <button type="button" class="chip" :class="{ active: showNsfw }" :aria-pressed="showNsfw" @click="toggleNsfw">
            18+ {{ showNsfw ? 'показаны' : 'скрыты' }}
          </button>
        </div>

        <Filter
          :search="filters.search"
          :available-tags="dictionaries.tags"
          :available-artists="dictionaries.artists"
          :available-characters="dictionaries.characters"
          :selected-tags="filters.tags"
          :selected-artists="filters.artists"
          :selected-characters="filters.characters"
          :current-sort="filters.sort"
          @search="applyFilters({ search: $event })"
          @filter-tags="applyFilters({ tags: $event })"
          @filter-artists="applyFilters({ artists: $event })"
          @filter-characters="applyFilters({ characters: $event })"
          @sort-change="applyFilters({ sort: $event })"
          @clear-filters="handleClearFilters"
        />

        <div v-if="error && !loading" class="state-box" role="alert">
          <i class="fas fa-exclamation-triangle"></i>
          <h3>Что-то пошло не так</h3>
          <p>{{ error }}</p>
          <button type="button" class="btn btn-primary" @click="reload">Повторить</button>
        </div>

        <div v-else-if="!loading && !visibleArts.length" class="state-box">
          <i class="fas fa-search"></i>
          <h3>Арты не найдены</h3>
          <p>Попробуйте изменить или сбросить фильтры.</p>
          <button type="button" class="btn btn-primary" @click="handleClearFilters">Сбросить фильтры</button>
        </div>

        <ArtMasonry v-else :items="tiles" :loading="loading" @open="openArt" />

        <div v-if="hasMoreArts && !loading" class="more">
          <button type="button" class="btn btn-primary" :disabled="loadingMore" @click="fetchArts({ append: true })">
            {{ loadingMore ? 'Загружаем…' : 'Загрузить ещё' }}
          </button>
        </div>
      </div>
    </section>

    <Reference />

    <GalleryLightbox
      :lightbox="lightbox.lightbox"
      :can-go-previous="lightbox.canGoPrevious.value"
      :can-go-next="lightbox.canGoNext.value"
      @close="lightbox.closeLightbox"
      @previous="lightbox.previousArt"
      @next="lightbox.nextArt"
    />

    <!-- Уведомления -->
    <div v-if="notification.show" class="ft-notification" :class="notification.type">
      <span class="ft-notification-emoji">{{ getNotificationEmoji() }}</span>
      <span>{{ notification.message }}</span>
      <button @click="closeNotification">×</button>
    </div>
  </div>
</template>

<script setup>
import '@/components/story/story.css'
import '@/components/story/page.css'
import { ref, computed, reactive, watch, onMounted, onBeforeUnmount } from 'vue'
import { useRoute } from 'vue-router'
import Reference from './GalleryReference.vue'
import Filter from './Filter.vue'
import PageHero from '@/components/story/PageHero.vue'
import ArtMasonry from '@/components/ui/ArtMasonry.vue'
import { scrollToId, useReveal } from '@/composables/useStoryPage'
import GalleryLightbox from './GalleryLightbox.vue'
import { furryApi as api } from '@/api'
import { useLightbox } from '@/composables/useLightbox'
import { useNotifications } from '@/composables/useNotifications'
import { useNsfwToggle } from '@/composables/useNsfwToggle'
import { pluralize } from '@/utils/format'

const ITEMS_PER_PAGE = parseInt(import.meta.env.VITE_ARTS_PER_PAGE) || 24

const route = useRoute()
const { notification, showNotification, closeNotification, getNotificationEmoji } = useNotifications()
const { showNsfw, toggle: toggleNsfw } = useNsfwToggle() // общий переключатель с Reference.vue

const filters = reactive({
  search: typeof route.query.search === 'string' ? route.query.search.slice(0, 80) : '',
  tags: [],
  artists: [],
  characters: [],
  sort: 'newest'
})

const arts = ref([])
const dictionaries = reactive({ artists: [], tags: [], characters: [] })
const loading = ref(true)
const loadingMore = ref(false)
const error = ref('')
const hasMoreArts = ref(false)

const root = ref(null)
const { ready } = useReveal(root)

// Первый экран: все арты без 18+, чтобы цифры были честными и не зависели от фильтров
const showcase = ref([])
const heroStats = computed(() => {
  const all = showcase.value
  if (!all.length) return []
  const artists = new Set(all.map(art => art.artist_name).filter(Boolean)).size
  return [
    { value: all.length, label: pluralize(all.length, ['арт', 'арта', 'артов']) },
    { value: artists, label: pluralize(artists, ['художник', 'художника', 'художников']) }
  ]
})
const stripImages = computed(() => showcase.value.slice(3, 21).map(art => art.thumbnail_url || art.image_url))

// Пока перезагружается выдача после выключения 18+, такие арты уже не показываются
const visibleArts = computed(() => (showNsfw.value ? arts.value : arts.value.filter(art => !art.is_nsfw)))
const lightbox = useLightbox(visibleArts)
const tiles = computed(() => visibleArts.value.map(art => ({
  src: art.thumbnail_url || art.image_url,
  title: art.title || 'Арт без названия',
  sub: art.artist_name,
  badge: art.is_nsfw ? '18+' : ''
})))
const openArt = (index) => lightbox.openLightbox(visibleArts.value[index])

const countLabel = computed(() => {
  const count = visibleArts.value.length
  return `${hasMoreArts.value ? 'Показано ' : ''}${count} ${pluralize(count, ['арт', 'арта', 'артов'])}`
})

// Номер последнего запроса: ответы более ранних отбрасываются
let latest = 0

async function fetchArts({ append = false } = {}) {
  if (append && (loading.value || loadingMore.value)) return
  const id = ++latest
  if (append) loadingMore.value = true
  else {
    loading.value = true
    loadingMore.value = false
  }
  error.value = ''

  try {
    const page = await api.getFurryArts({
      ...filters,
      search: filters.search.trim(),
      showNsfw: showNsfw.value,
      limit: ITEMS_PER_PAGE,
      offset: append ? arts.value.length : 0
    })
    if (id !== latest) return
    arts.value = append ? [...arts.value, ...page] : page
    hasMoreArts.value = page.length === ITEMS_PER_PAGE
  } catch (err) {
    if (id !== latest) return
    console.error('Ошибка загрузки артов:', err)
    if (append) showNotification('Не удалось загрузить ещё арты', 'error')
    else error.value = err.message || 'Ошибка загрузки фурри-артов'
  } finally {
    if (id === latest) {
      loading.value = false
      loadingMore.value = false
    }
  }
}

// Списки фильтров: без них галерея работает, поэтому их ошибка не мешает показу артов
async function fetchDictionaries() {
  const options = { sfwOnly: !showNsfw.value }
  const [artists, tags, characters] = await Promise.allSettled([
    api.getFurryArtists(options), api.getFurryTags(options), api.getSpecies(options)
  ])
  for (const [key, result] of Object.entries({ artists, tags, characters })) {
    if (result.status === 'fulfilled') dictionaries[key] = result.value
    else console.error('Ошибка загрузки фильтров:', result.reason)
  }
}

const reload = () => {
  fetchArts()
  if (!dictionaries.artists.length) fetchDictionaries()
}

function applyFilters(patch) {
  Object.assign(filters, patch)
  fetchArts()
}

const handleClearFilters = () => {
  applyFilters({ search: '', tags: [], artists: [], characters: [], sort: 'newest' })
  showNotification('Все фильтры сброшены! 🧹', 'success')
}

watch(showNsfw, (value) => {
  showNotification(value ? 'NSFW контент включен 🔞' : 'Только SFW контент ✅', 'info')
  fetchArts()
  fetchDictionaries()
})

onMounted(() => {
  window.addEventListener('keydown', lightbox.handleKeyDown)
  fetchArts()
  fetchDictionaries()
  api.getFurryArts({ showNsfw: false, sort: 'newest', limit: 0 })
    .then(all => { showcase.value = all })
    .catch(err => console.warn('Не удалось загрузить первый экран галереи:', err))
})

onBeforeUnmount(() => {
  latest++
  lightbox.closeLightbox()
  window.removeEventListener('keydown', lightbox.handleKeyDown)
  closeNotification()
})
</script>

<style scoped>
.more { display: flex; justify-content: center; margin-top: 2rem; }

/* фильтры в стиле страницы: пилюли вместо прямоугольников */
.gallery-page :deep(.search-input) { border-radius: var(--radius-pill); padding-block: 0.9rem; }
.gallery-page :deep(.filter-btn),
.gallery-page :deep(.clear-all-btn) { border-radius: var(--radius-pill); font-weight: 700; }
.gallery-page :deep(.dropdown-content),
.gallery-page :deep(.active-filters) { border-radius: var(--radius-md); }

/* Уведомления */
.ft-notification {
  position: fixed;
  bottom: 1.5rem;
  right: 1.5rem;
  z-index: 10000;
  display: flex;
  align-items: center;
  gap: 0.75rem;
  min-width: min(320px, calc(100vw - 2rem));
  max-width: 360px;
  padding: 0.9rem 0.95rem 0.9rem 0.9rem;
  border-radius: var(--radius-md);
  border: 1px solid rgb(var(--white-rgb) / 0.14);
  color: #fff;
  font-weight: 700;
  line-height: 1.45;
  letter-spacing: 0.01em;
  backdrop-filter: blur(14px);
  -webkit-backdrop-filter: blur(14px);
  box-shadow: 0 16px 40px rgba(15, 23, 42, 0.35);
  animation: slideInRight 0.28s ease-out;
}

.ft-notification.success {
  background: linear-gradient(135deg, rgba(22, 163, 74, 0.9), rgba(34, 197, 94, 0.82));
}

.ft-notification.error {
  background: linear-gradient(135deg, rgba(220, 38, 38, 0.92), rgba(239, 68, 68, 0.82));
}

.ft-notification.info {
  background: linear-gradient(135deg, rgba(14, 116, 144, 0.92), rgba(59, 130, 246, 0.82));
}

.ft-notification.warning {
  background: linear-gradient(135deg, rgba(202, 138, 4, 0.95), rgba(245, 158, 11, 0.82));
}

.ft-notification-emoji {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 2rem;
  height: 2rem;
  flex-shrink: 0;
  border-radius: 0.75rem;
  background: rgb(var(--white-rgb) / 0.16);
  box-shadow: inset 0 0 0 1px rgb(var(--white-rgb) / 0.1);
}

.ft-notification button {
  position: absolute;
  top: 0.45rem;
  right: 0.45rem;
  background: rgba(15, 23, 42, 0.18);
  border: 1px solid rgb(var(--white-rgb) / 0.14);
  color: inherit;
  cursor: pointer;
  font-size: 1.1rem;
  line-height: 1;
  padding: 0;
  width: 1.75rem;
  height: 1.75rem;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 999px;
  transition: background 0.2s ease, transform 0.2s ease;
}

.ft-notification button:hover {
  background: rgba(15, 23, 42, 0.28);
  transform: scale(1.05);
}

@keyframes slideInRight {
  from {
    opacity: 0;
    transform: translateX(20px) scale(0.98);
  }
  to {
    opacity: 1;
    transform: translateX(0) scale(1);
  }
}

@media (max-width: 768px) {
  .ft-notification {
    left: 1rem;
    right: 1rem;
    bottom: 1rem;
    max-width: none;
  }
}
</style>
