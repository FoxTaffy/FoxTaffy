<template>
  <div class="ft-furry-gallery-page">
    <h1 class="sr-only">Галерея артов Fox Taffy</h1>

    <!-- Референс персонажа -->
    <Reference />

    <!-- Фильтры -->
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

    <!-- Галерея -->
    <section class="ft-furry-arts-gallery">
      <!-- Скелетон загрузки -->
      <GallerySkeleton v-if="loading" :count="12" />

      <!-- Ошибка -->
      <div v-else-if="error" class="ft-error-container">
        <div class="ft-error-emoji">😿</div>
        <p>Упс! Что-то пошло не так...</p>
        <p class="ft-error-message">{{ error }}</p>
        <button @click="reload" class="ft-retry-btn">
          <i class="fas fa-redo"></i>
          Попробовать снова
        </button>
      </div>

      <!-- Пустой результат -->
      <div v-else-if="!visibleArts.length" class="ft-no-arts-message">
        <div class="ft-empty-emoji">🔍</div>
        <p>Фурри-арты не найдены TwT</p>
        <p class="ft-no-arts-hint">Попробуйте изменить фильтры или поискать другие виды</p>
        <button @click="handleClearFilters" class="ft-reset-search-btn">
          <i class="fas fa-broom"></i>
          Сбросить все фильтры
        </button>
      </div>

      <!-- Контент с артами -->
      <div v-else>
        <!-- Панель результатов -->
        <div class="ft-results-bar">
          <div class="ft-results-count">
            <i class="fas fa-images"></i>
            <span>{{ countLabel }}</span>
          </div>
          <div class="ft-results-filters" v-if="hasActiveFilters">
            <span class="ft-filter-badge" v-if="filters.search">
              <i class="fas fa-search"></i> {{ filters.search }}
            </span>
            <span class="ft-filter-badge" v-if="filters.tags.length">
              <i class="fas fa-tags"></i> {{ filters.tags.length }}
            </span>
            <span class="ft-filter-badge" v-if="filters.artists.length">
              <i class="fas fa-palette"></i> {{ filters.artists.length }}
            </span>
            <span class="ft-filter-badge" v-if="filters.characters.length">
              <i class="fas fa-paw"></i> {{ filters.characters.length }}
            </span>
          </div>
        </div>

        <!-- Masonry-сетка артов: filterKey вызывает re-render с анимацией при смене фильтров -->
        <Transition name="ft-grid-switch" mode="out-in">
          <GalleryGrid
            :key="filterKey"
            :arts="visibleArts"
            @open-lightbox="lightbox.openLightbox"
            @filter-artist="quickFilter('artists', $event, 'художнику')"
            @filter-character="quickFilter('characters', $event, 'персонажу')"
            @filter-tag="quickFilter('tags', $event, 'тегу')"
          />
        </Transition>
      </div>

      <!-- Кнопка "Загрузить ещё" -->
      <div v-if="hasMoreArts && !loading" class="ft-load-more-container">
        <button @click="fetchArts({ append: true })" class="ft-load-more-btn" :disabled="loadingMore">
          <span v-if="loadingMore"><i class="fas fa-spinner fa-spin"></i></span>
          <span v-else><i class="fas fa-paw"></i></span>
          <span>{{ loadingMore ? 'Загружаем...' : 'Загрузить ещё артов OwO' }}</span>
        </button>
      </div>
    </section>

    <!-- Лайтбокс -->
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
import { ref, computed, reactive, watch, onMounted, onBeforeUnmount } from 'vue'
import { useRoute } from 'vue-router'
import Reference from './GalleryReference.vue'
import Filter from './Filter.vue'
import GalleryGrid from './GalleryGrid.vue'
import GallerySkeleton from './GallerySkeleton.vue'
import GalleryLightbox from './GalleryLightbox.vue'
import { furryApi as api } from '@/api'
import { useLightbox } from '@/composables/useLightbox'
import { useNotifications } from '@/composables/useNotifications'
import { useNsfwToggle } from '@/composables/useNsfwToggle'
import { pluralize } from '@/utils/format'

const ITEMS_PER_PAGE = parseInt(import.meta.env.VITE_ARTS_PER_PAGE) || 24

const route = useRoute()
const { notification, showNotification, closeNotification, getNotificationEmoji } = useNotifications()
const { showNsfw } = useNsfwToggle() // общий переключатель с Reference.vue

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
// Меняется вместе с новой выдачей: сетка перемонтируется с анимацией
const filterKey = ref(0)

// Пока перезагружается выдача после выключения 18+, такие арты уже не показываются
const visibleArts = computed(() => (showNsfw.value ? arts.value : arts.value.filter(art => !art.is_nsfw)))
const lightbox = useLightbox(visibleArts)

const hasActiveFilters = computed(() =>
  !!(filters.search.trim() || filters.tags.length || filters.artists.length || filters.characters.length))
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
    if (!append) filterKey.value++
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

function quickFilter(kind, name, label) {
  applyFilters({ tags: [], artists: [], characters: [], [kind]: [name] })
  showNotification(`Фильтр по ${label}: ${name}`, 'info')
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
})

onBeforeUnmount(() => {
  latest++
  lightbox.closeLightbox()
  window.removeEventListener('keydown', lightbox.handleKeyDown)
  closeNotification()
})
</script>

<style scoped>
.ft-furry-gallery-page {
  max-width: 1200px;
  margin: 0 auto;
  padding: 2rem 1rem;
  font-family: 'Nunito', sans-serif;
  color: var(--text-light);
}

.ft-furry-arts-gallery {
  margin-bottom: 2rem;
}

/* Панель результатов (Pinterest-style) */
.ft-results-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 1rem 0;
  margin-bottom: 1.5rem;
  border-bottom: 1px solid rgb(var(--white-rgb) / 0.1);
}

.ft-results-count {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  font-size: 1.1rem;
  font-weight: 600;
  color: var(--text-light);
}

.ft-results-count i {
  color: var(--accent-orange);
  font-size: 1.2rem;
}

.ft-results-filters {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  flex-wrap: wrap;
}

.ft-filter-badge {
  display: inline-flex;
  align-items: center;
  gap: 0.4rem;
  padding: 0.4rem 0.8rem;
  background: rgb(var(--accent-orange-rgb) / 0.15);
  border: 1px solid rgb(var(--accent-orange-rgb) / 0.3);
  border-radius: var(--radius-md);
  font-size: 0.85rem;
  color: var(--accent-orange);
  font-weight: 500;
}

.ft-filter-badge i {
  font-size: 0.8rem;
}

/* Ошибки и пустые состояния */
.ft-error-container,
.ft-no-arts-message {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 4rem 0;
  color: var(--text-muted);
  text-align: center;
}

.ft-error-emoji,
.ft-empty-emoji {
  font-size: 4rem;
  margin-bottom: 1rem;
  opacity: 0.7;
}

.ft-retry-btn,
.ft-reset-search-btn {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  margin-top: 1rem;
  background: var(--accent-orange);
  color: white;
  border: none;
  border-radius: 2rem;
  padding: 0.7rem 1.2rem;
  cursor: pointer;
  font-family: inherit;
  font-weight: 600;
  transition: var(--transition);
}

.ft-retry-btn:hover,
.ft-reset-search-btn:hover {
  background: #ff8f4f;
  transform: translateY(-2px);
}

/* Кнопка "Загрузить ещё" */
.ft-load-more-container {
  display: flex;
  justify-content: center;
  margin-top: 3rem;
}

.ft-load-more-btn {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  background: linear-gradient(135deg, var(--accent-orange), #ff8f4f);
  border: none;
  color: white;
  padding: 1rem 2rem;
  border-radius: 2rem;
  cursor: pointer;
  font-size: 1rem;
  font-weight: 600;
  transition: var(--transition);
  font-family: inherit;
}

.ft-load-more-btn:hover:not(:disabled) {
  background: linear-gradient(135deg, #ff8f4f, #ffa366);
  transform: translateY(-2px);
  box-shadow: 0 4px 12px rgb(var(--accent-orange-rgb) / 0.3);
}

.ft-load-more-btn:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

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

/* ===================================================
   Анимация переключения галереи при смене фильтров
   =================================================== */

.ft-grid-switch-enter-active {
  transition: opacity 0.3s ease, transform 0.3s cubic-bezier(0.4, 0, 0.2, 1);
}

.ft-grid-switch-leave-active {
  transition: opacity 0.2s ease, transform 0.2s ease;
}

.ft-grid-switch-enter-from {
  opacity: 0;
  transform: translateY(10px) scale(0.99);
}

.ft-grid-switch-leave-to {
  opacity: 0;
  transform: translateY(-6px) scale(0.99);
}

/* Адаптивность */
@media (max-width: 768px) {
  .ft-furry-gallery-page {
    padding: 1rem 0.5rem;
  }

  .ft-results-bar {
    flex-direction: column;
    align-items: flex-start;
    gap: 0.75rem;
    padding: 0.75rem 0;
  }

  .ft-results-count {
    font-size: 1rem;
  }

  .ft-results-filters {
    width: 100%;
  }

  .ft-filter-badge {
    font-size: 0.75rem;
    padding: 0.3rem 0.6rem;
  }

  .ft-notification {
    left: 1rem;
    right: 1rem;
    bottom: 1rem;
    max-width: none;
  }
}
</style>
