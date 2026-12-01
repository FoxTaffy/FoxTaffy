<template>
  <section class="gallery-filters">
    <!-- Поисковая строка -->
    <div class="search-container">
      <input 
        type="text" 
        :value="searchQuery" 
        @input="handleSearchInput"
        placeholder="Поиск артов..." 
        class="search-input"
      >
      <i class="fas fa-search search-icon"></i>
      <button 
        v-if="searchQuery" 
        @click="clearSearch" 
        class="search-clear"
      >
        <i class="fas fa-times"></i>
      </button>
    </div>

    <!-- Основные фильтры -->
    <div ref="filtersRow" class="filters-row">
      
      <!-- Теги, художники, персонажи: один и тот же список с галочками -->
      <div v-for="group in groups" :key="group.id" class="filter-dropdown">
        <button
          class="filter-btn"
          @click="toggleDropdown(group.id)"
          :class="{ active: group.selected.length > 0 }"
        >
          <i :class="group.icon"></i>
          <span>{{ group.label }}</span>
          <span v-if="group.selected.length > 0" class="filter-count">{{ group.selected.length }}</span>
          <span class="filter-chevron" :class="{ rotated: openDropdown === group.id }"><i class="fas fa-chevron-down"></i></span>
        </button>

        <Transition name="ft-dropdown">
          <div v-if="openDropdown === group.id" class="dropdown-content">
            <div class="dropdown-header">
              <span>{{ group.title }}</span>
              <button @click="group.change([])" class="clear-btn">Очистить</button>
            </div>
            <div class="dropdown-list">
              <label v-for="item in group.items" :key="item.id" class="dropdown-item">
                <input
                  type="checkbox"
                  :value="item.name"
                  :checked="group.selected.includes(item.name)"
                  @change="toggleValue(group, item.name, $event.target.checked)"
                >
                <div v-if="!group.avatar" class="tag-color"></div>
                <img v-else :src="item.avatar_url || group.avatar(item.name, 32)" :alt="item.name" class="item-avatar">
                <span class="item-name">{{ item.name }}</span>
                <i v-if="item.is_friend" class="fas fa-star friend-star"></i>
                <span class="item-count">({{ item.count || 0 }})</span>
              </label>
            </div>
          </div>
        </Transition>
      </div>

      <!-- Сортировка -->
      <div class="filter-dropdown">
        <button 
          class="filter-btn" 
          @click="toggleDropdown('sort')"
        >
          <i class="fas fa-sort"></i>
          <span>{{ getSortLabel(currentSort) }}</span>
          <span class="filter-chevron" :class="{ rotated: openDropdown === 'sort' }"><i class="fas fa-chevron-down"></i></span>
        </button>
        
        <Transition name="ft-dropdown">
          <div v-if="openDropdown === 'sort'" class="dropdown-content">
            <div class="dropdown-header">
              <span>Сортировать по</span>
            </div>
            <div class="dropdown-list">
              <button
                v-for="option in sortOptions"
                :key="option.value"
                class="dropdown-item sort-item"
                :class="{ active: currentSort === option.value }"
                @click="setSort(option.value)"
              >
                <i :class="option.icon"></i>
                <span class="item-name">{{ option.label }}</span>
                <i v-if="currentSort === option.value" class="fas fa-check"></i>
              </button>
            </div>
          </div>
        </Transition>
      </div>

      <!-- Кнопка сброса -->
      <button 
        v-if="hasActiveFilters" 
        @click="clearAllFilters" 
        class="clear-all-btn"
      >
        <i class="fas fa-times"></i>
        <span>Сбросить ({{ activeFiltersCount }})</span>
      </button>
    </div>

    <!-- Активные фильтры -->
    <Transition name="ft-filters-panel">
    <div v-if="hasActiveFilters" class="active-filters">
      <div class="active-filters-header">
        <i class="fas fa-filter"></i>
        <span>Активные фильтры:</span>
      </div>
      <div class="active-filter-pills">
        <!-- Поиск -->
        <div v-if="searchQuery" class="filter-pill search-pill">
          <i class="fas fa-search"></i>
          <span>{{ searchQuery }}</span>
          <button @click="clearSearch"><i class="fas fa-times"></i></button>
        </div>
        
        <!-- Выбранные теги, художники и персонажи -->
        <template v-for="group in groups" :key="group.id">
          <div
            v-for="name in group.selected"
            :key="group.id + name"
            class="filter-pill"
            :class="group.pill"
            @click="toggleValue(group, name, false)"
          >
            <div v-if="!group.avatar" class="tag-color"></div>
            <img v-else :src="avatarOf(group, name)" :alt="name" class="pill-avatar">
            <span>{{ name }}</span>
            <button @click.stop="toggleValue(group, name, false)"><i class="fas fa-times"></i></button>
          </div>
        </template>
      </div>
    </div>
    </Transition>
  </section>
</template>

<script setup>
import { artistAvatar, characterAvatar } from '@/utils/avatar'
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'

const DEBOUNCE_DELAY = 300
let searchTimeout = null

const props = defineProps({
  availableTags: { type: Array, default: () => [] },
  availableArtists: { type: Array, default: () => [] },
  availableCharacters: { type: Array, default: () => [] },
  selectedTags: { type: Array, default: () => [] },
  selectedArtists: { type: Array, default: () => [] },
  selectedCharacters: { type: Array, default: () => [] },
  currentSort: { type: String, default: 'newest' },
  search: { type: String, default: '' }
})

const emit = defineEmits([
  'search',
  'filter-tags',
  'filter-artists',
  'filter-characters',
  'sort-change',
  'clear-filters'
])

// Три фильтра с галочками отличаются только этим описанием
const groups = computed(() => [
  {
    id: 'tags', label: 'Теги', title: 'Выберите теги', icon: 'fas fa-tags', pill: 'tag-pill',
    items: props.availableTags, selected: props.selectedTags, change: values => emit('filter-tags', values)
  },
  {
    id: 'artists', label: 'Художники', title: 'Выберите художников', icon: 'fas fa-palette', pill: 'artist-pill',
    items: props.availableArtists, selected: props.selectedArtists, change: values => emit('filter-artists', values),
    avatar: artistAvatar
  },
  {
    id: 'characters', label: 'Персонажи', title: 'Выберите персонажей', icon: 'fas fa-paw', pill: 'character-pill',
    items: props.availableCharacters, selected: props.selectedCharacters, change: values => emit('filter-characters', values),
    avatar: characterAvatar
  }
])

const toggleValue = (group, name, checked) =>
  group.change(checked ? [...group.selected, name] : group.selected.filter(value => value !== name))

const avatarOf = (group, name) => group.items.find(item => item.name === name)?.avatar_url || group.avatar(name, 32)

const sortOptions = [
  { label: 'Новые сначала', value: 'newest', icon: 'fas fa-clock' },
  { label: 'Старые сначала', value: 'oldest', icon: 'fas fa-history' },
  { label: 'По алфавиту А-Я', value: 'alphabetical', icon: 'fas fa-sort-alpha-down' },
  { label: 'По алфавиту Я-А', value: 'alphabetical-desc', icon: 'fas fa-sort-alpha-up' },
  { label: 'По художнику', value: 'artist', icon: 'fas fa-user' }
]
const getSortLabel = (value) => sortOptions.find(option => option.value === value)?.label || 'Сортировка'

// ── Поиск: поле обновляется сразу, запрос — после паузы ──
const searchQuery = ref(props.search)
watch(() => props.search, (value) => {
  if (value.trim() !== searchQuery.value.trim()) {
    clearTimeout(searchTimeout)
    searchQuery.value = value
  }
})
const handleSearchInput = (event) => {
  searchQuery.value = event.target.value
  clearTimeout(searchTimeout)
  searchTimeout = setTimeout(() => emit('search', searchQuery.value), DEBOUNCE_DELAY)
}
const clearSearch = () => {
  clearTimeout(searchTimeout)
  searchQuery.value = ''
  emit('search', '')
}

const activeFiltersCount = computed(() =>
  (searchQuery.value.trim() ? 1 : 0) +
  props.selectedTags.length + props.selectedArtists.length + props.selectedCharacters.length +
  (props.currentSort !== 'newest' ? 1 : 0))
const hasActiveFilters = computed(() => activeFiltersCount.value > 0)

// ── Выпадающие списки: открыт не больше чем один ──
const openDropdown = ref(null)
const filtersRow = ref(null)
const toggleDropdown = (id) => { openDropdown.value = openDropdown.value === id ? null : id }

const setSort = (value) => {
  openDropdown.value = null
  emit('sort-change', value)
}

const clearAllFilters = () => {
  clearTimeout(searchTimeout)
  searchQuery.value = ''
  openDropdown.value = null
  emit('clear-filters')
}

const handleClickOutside = (event) => {
  const dropdowns = filtersRow.value?.querySelectorAll('.filter-dropdown') || []
  if (![...dropdowns].some(dropdown => dropdown.contains(event.target))) openDropdown.value = null
}

onMounted(() => document.addEventListener('click', handleClickOutside))
onBeforeUnmount(() => {
  clearTimeout(searchTimeout)
  document.removeEventListener('click', handleClickOutside)
})
</script>

<style scoped>
/* ✅ ВСЕ СТИЛИ ОСТАЮТСЯ БЕЗ ИЗМЕНЕНИЙ - ОНИ УЖЕ ПРАВИЛЬНЫЕ */

.gallery-filters {
  margin-bottom: 2rem;
  font-family: 'Nunito', sans-serif;
}

/* Поисковая строка */
.search-container {
  position: relative;
  margin-bottom: 1rem;
}

.search-input {
  width: 100%;
  padding: 0.75rem 1rem 0.75rem 2.5rem;
  border: 1px solid rgb(var(--white-rgb) / 0.1);
  border-radius: var(--radius-sm);
  background: rgb(var(--white-rgb) / 0.05);
  color: var(--text-light);
  font-size: 1rem;
  transition: var(--transition);
  font-family: inherit;
}

.search-input:focus {
  outline: none;
  border-color: var(--accent-orange);
  background: rgb(var(--white-rgb) / 0.08);
}

.search-input::placeholder {
  color: var(--text-muted);
}

.search-icon {
  position: absolute;
  left: 0.75rem;
  top: 50%;
  transform: translateY(-50%);
  color: var(--text-muted);
  pointer-events: none;
}

.search-clear {
  position: absolute;
  right: 0.5rem;
  top: 50%;
  transform: translateY(-50%);
  width: 1.5rem;
  height: 1.5rem;
  border: none;
  border-radius: 50%;
  background: rgb(var(--white-rgb) / 0.1);
  color: var(--text-muted);
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 0.75rem;
}

.search-clear:hover {
  background: rgba(255, 0, 0, 0.2);
  color: #ff5252;
}

/* Ряд фильтров */
.filters-row {
  display: flex;
  flex-wrap: wrap;
  gap: 0.75rem;
  align-items: center;
  margin-bottom: 1rem;
}

/* Базовые стили кнопок */
.filter-btn {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  padding: 0.75rem 1rem;
  border: 1px solid rgb(var(--white-rgb) / 0.1);
  border-radius: var(--radius-sm);
  background: rgb(var(--white-rgb) / 0.05);
  color: var(--text-light);
  cursor: pointer;
  font-size: 0.9rem;
  font-weight: 500;
  transition: var(--transition);
  font-family: inherit;
  white-space: nowrap;
}

.filter-btn:hover {
  background: rgb(var(--white-rgb) / 0.1);
  border-color: rgb(var(--white-rgb) / 0.2);
}

.filter-btn.active {
  background: rgb(var(--accent-orange-rgb) / 0.2);
  border-color: rgb(var(--accent-orange-rgb) / 0.5);
  color: var(--accent-orange);
}

/* Специальные стили для контент фильтра */
.filter-btn.content-btn.sfw {
  background: rgb(var(--accent-green-rgb) / 0.2);
  border-color: rgb(var(--accent-green-rgb) / 0.5);
  color: var(--accent-green);
}

.filter-btn.content-btn.nsfw {
  background: rgba(255, 107, 107, 0.2);
  border-color: rgba(255, 107, 107, 0.5);
  color: var(--danger);
}

.filter-count {
  background: var(--accent-orange);
  color: white;
  font-size: 0.7rem;
  padding: 0.2rem 0.4rem;
  border-radius: 0.75rem;
  font-weight: 600;
  min-width: 1.2rem;
  text-align: center;
}

.filter-chevron {
  display: inline-flex;
  transition: transform 0.3s ease;
}

.filter-chevron.rotated {
  transform: rotate(180deg);
}

/* Дропдауны */
.filter-dropdown {
  position: relative;
}

.dropdown-content {
  position: absolute;
  top: calc(100% + 0.5rem);
  left: 0;
  min-width: 280px;
  max-width: 400px;
  background: rgba(20, 20, 20, 0.95);
  border: 1px solid rgb(var(--white-rgb) / 0.1);
  border-radius: var(--radius-sm);
  box-shadow: 0 10px 30px rgba(0, 0, 0, 0.5);
  z-index: 1000;
  backdrop-filter: blur(10px);
}

.dropdown-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 0.75rem 1rem;
  border-bottom: 1px solid rgb(var(--white-rgb) / 0.1);
  font-weight: 600;
  color: var(--text-light);
  font-size: 0.9rem;
}

.clear-btn {
  background: none;
  border: none;
  color: var(--accent-orange);
  cursor: pointer;
  font-size: 0.8rem;
  padding: 0.25rem 0.5rem;
  border-radius: 0.25rem;
  font-family: inherit;
}

.clear-btn:hover {
  background: rgb(var(--accent-orange-rgb) / 0.1);
}

.dropdown-list {
  max-height: 250px;
  overflow-y: auto;
  padding: 0.5rem 0;
}

.dropdown-item {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  padding: 0.5rem 1rem;
  cursor: pointer;
  transition: background 0.2s ease;
  border: none;
  background: none;
  color: var(--text-light);
  width: 100%;
  text-align: left;
  font-family: inherit;
}

.dropdown-item:hover {
  background: rgb(var(--white-rgb) / 0.05);
}

.dropdown-item.active {
  background: rgb(var(--accent-orange-rgb) / 0.1);
  color: var(--accent-orange);
}

/* Специальные стили для контент элементов */
.content-item {
  flex-direction: column;
  align-items: flex-start;
  gap: 0.25rem;
  padding: 0.75rem 1rem;
}

.content-item .item-name {
  font-weight: 600;
}

.content-item .item-description {
  font-size: 0.8rem;
  color: var(--text-muted);
  margin-left: 1.5rem;
}

.sfw-item:hover,
.sfw-item.active {
  background: rgb(var(--accent-green-rgb) / 0.1);
  color: var(--accent-green);
}

.nsfw-item:hover,
.nsfw-item.active {
  background: rgba(255, 107, 107, 0.1);
  color: var(--danger);
}

.dropdown-item input[type="checkbox"] {
  width: 1rem;
  height: 1rem;
  accent-color: var(--accent-orange);
}

.tag-color {
  width: 0.75rem;
  height: 0.75rem;
  border-radius: 50%;
  background: var(--accent-orange);
  flex-shrink: 0;
}

.item-avatar {
  width: 1.5rem;
  height: 1.5rem;
  border-radius: 50%;
  object-fit: cover;
  flex-shrink: 0;
}

.item-name {
  flex: 1;
  font-weight: 500;
}

.item-count {
  color: var(--text-muted);
  font-size: 0.8rem;
  margin-left: auto;
}

.friend-star {
  color: var(--accent-gold);
  font-size: 0.7rem;
}

.sort-item {
  justify-content: space-between;
}

/* Кнопка очистки всех фильтров */
.clear-all-btn {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  padding: 0.75rem 1rem;
  border: 1px solid rgba(244, 67, 54, 0.3);
  border-radius: var(--radius-sm);
  background: rgba(244, 67, 54, 0.1);
  color: var(--danger);
  cursor: pointer;
  font-size: 0.9rem;
  font-weight: 500;
  margin-left: auto;
  font-family: inherit;
}

.clear-all-btn:hover {
  background: rgba(244, 67, 54, 0.2);
}

/* Активные фильтры */
.active-filters {
  padding: 1rem;
  background: rgb(var(--white-rgb) / 0.02);
  border: 1px solid rgb(var(--white-rgb) / 0.05);
  border-radius: var(--radius-sm);
}

.active-filters-header {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  margin-bottom: 0.75rem;
  font-weight: 600;
  color: var(--text-light);
  font-size: 0.9rem;
}

.active-filter-pills {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
}

.filter-pill {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  padding: 0.4rem 0.75rem;
  border-radius: var(--radius-md);
  font-size: 0.8rem;
  cursor: pointer;
  transition: all 0.2s ease;
  max-width: 200px;
}

.filter-pill button {
  width: 1rem;
  height: 1rem;
  border: none;
  border-radius: 50%;
  background: rgb(var(--white-rgb) / 0.2);
  color: inherit;
  cursor: pointer;
  font-size: 0.6rem;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.filter-pill button:hover {
  background: rgba(255, 0, 0, 0.3);
}

.filter-pill span {
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  flex: 1;
}

.pill-avatar {
  width: 1rem;
  height: 1rem;
  border-radius: 50%;
  object-fit: cover;
  flex-shrink: 0;
}

/* Цвета пилюль */
.search-pill {
  background: rgba(33, 150, 243, 0.2);
  color: #2196f3;
  border: 1px solid rgba(33, 150, 243, 0.3);
}

.tag-pill {
  background: rgb(var(--accent-orange-rgb) / 0.2);
  color: var(--accent-orange);
  border: 1px solid rgb(var(--accent-orange-rgb) / 0.3);
}

.artist-pill {
  background: rgb(var(--accent-green-rgb) / 0.2);
  color: var(--accent-green);
  border: 1px solid rgb(var(--accent-green-rgb) / 0.3);
}

.character-pill {
  background: rgba(156, 39, 176, 0.2);
  color: #9c27b0;
  border: 1px solid rgba(156, 39, 176, 0.3);
}

.content-pill.sfw {
  background: rgb(var(--accent-green-rgb) / 0.2);
  color: var(--accent-green);
  border: 1px solid rgb(var(--accent-green-rgb) / 0.3);
}

.content-pill.nsfw {
  background: rgba(255, 107, 107, 0.2);
  color: var(--danger);
  border: 1px solid rgba(255, 107, 107, 0.3);
}

/* Адаптивность */
@media (max-width: 768px) {
  .filters-row {
    flex-direction: column;
    align-items: stretch;
    gap: 0.5rem;
  }

  .filter-btn {
    justify-content: space-between;
    width: 100%;
  }

  .dropdown-content {
    position: fixed;
    top: 50%;
    left: 50%;
    transform: translate(-50%, -50%);
    width: 90vw;
    max-width: 400px;
    max-height: 70vh;
  }

  .clear-all-btn {
    margin-left: 0;
    justify-content: center;
  }

  .active-filter-pills {
    justify-content: center;
  }
}

/* ===================================================
   АНИМАЦИИ ДРОПДАУНОВ
   =================================================== */

/* Открытие/закрытие дропдауна */
.ft-dropdown-enter-active {
  transition: opacity 0.2s ease, transform 0.2s cubic-bezier(0.4, 0, 0.2, 1);
}
.ft-dropdown-leave-active {
  transition: opacity 0.15s ease, transform 0.15s ease;
}
.ft-dropdown-enter-from {
  opacity: 0;
  transform: translateY(-6px) scale(0.97);
}
.ft-dropdown-leave-to {
  opacity: 0;
  transform: translateY(-4px) scale(0.98);
}

/* Панель активных фильтров */
.ft-filters-panel-enter-active {
  transition: opacity 0.25s ease, transform 0.25s cubic-bezier(0.4, 0, 0.2, 1),
              max-height 0.3s ease;
  overflow: hidden;
}
.ft-filters-panel-leave-active {
  transition: opacity 0.2s ease, transform 0.2s ease,
              max-height 0.25s ease;
  overflow: hidden;
}
.ft-filters-panel-enter-from {
  opacity: 0;
  transform: translateY(-8px);
  max-height: 0;
}
.ft-filters-panel-enter-to {
  max-height: 200px;
}
.ft-filters-panel-leave-to {
  opacity: 0;
  transform: translateY(-4px);
  max-height: 0;
}

@media (max-width: 768px) {
  .filter-btn > span:not(.filter-count) {
    flex: 1;
    text-align: left;
  }
}
</style>