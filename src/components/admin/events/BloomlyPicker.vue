<template>
  <ModalDialog :open="open" title="Мероприятия из Bloomly" size="lg" @close="$emit('close')">
    <div class="stack">
      <div class="toolbar">
        <label class="field">
          <i class="fas fa-search"></i>
          <input v-model="query" type="search" placeholder="Поиск в каталоге Bloomly…" aria-label="Поиск в каталоге Bloomly">
        </label>
      </div>

      <div class="tab-row" role="tablist">
        <button v-for="tab in SCOPES" :key="tab.key" type="button" class="tab" :class="{ active: scope === tab.key }" role="tab" :aria-selected="scope === tab.key" @click="scope = tab.key">
          {{ tab.label }}
        </button>
      </div>

      <p v-if="!loading && !error" class="hint">Найдено: {{ total }}</p>

      <div class="stack">
        <button v-for="item in items" :key="item.id" type="button" class="issue" :class="{ 'is-ok': isAdded(item) }" :disabled="!!picking" @click="pick(item)">
          <span v-if="picking === item.id" class="spinner spinner-sm"></span>
          <span v-else-if="isAdded(item)"><i class="fas fa-check-circle"></i></span>
          <span v-else><i class="fas fa-calendar-plus"></i></span>
          <span v-if="bannerProxyUrl(item.banner_url)" class="thumb"><img :src="bannerProxyUrl(item.banner_url)" alt="" loading="lazy"></span>
          <span class="grow">
            <strong>{{ item.title }}</strong><br>
            <span class="text-muted">{{ meta(item) }}</span>
          </span>
          <span class="text-muted">{{ isAdded(item) ? 'Уже на сайте' : 'Добавить' }}</span>
        </button>
      </div>

      <div v-if="loading" class="state-box"><div class="spinner"></div></div>
      <div v-else-if="error" class="state-box" role="alert">
        <i class="fas fa-exclamation-triangle"></i>
        <p>{{ error }}</p>
        <button type="button" class="btn btn-primary" @click="load(page)"><i class="fas fa-redo"></i> Повторить</button>
      </div>
      <div v-else-if="!items.length" class="state-box">
        <i class="fas fa-calendar-times"></i>
        <p>Ничего не найдено</p>
      </div>
      <button v-else-if="hasMore" type="button" class="btn" @click="load(page + 1)">Показать ещё</button>
    </div>
  </ModalDialog>
</template>

<script setup>
import { onBeforeUnmount, ref, watch } from 'vue'
import { bloomlyApi } from '@/api/bloomly.js'
import { mediaApi } from '@/api/media.js'
import { notify } from '@/composables/useAdminNotify.js'
import { addedKeys, bannerProxyUrl, bloomlyDay, bloomlyToForm, countryName } from '@/utils/bloomlyEvent.js'
import ModalDialog from '../ModalDialog.vue'

const props = defineProps({
  open: { type: Boolean, default: false },
  // Мероприятия сайта — чтобы пометить уже добавленные
  existing: { type: Array, default: () => [] }
})
const emit = defineEmits(['close', 'picked'])

const SCOPES = [{ key: 'upcoming', label: 'Предстоящие' }, { key: 'past', label: 'Прошедшие' }]

const query = ref('')
const scope = ref('upcoming')
const items = ref([])
const page = ref(1)
const total = ref(0)
const hasMore = ref(false)
const loading = ref(false)
const error = ref('')
const picking = ref(null)

let latest = 0
let timer = null

const isAdded = (item) => addedKeys(props.existing)(item)

const formatDay = (value) => bloomlyDay(value).split('-').reverse().join('.')
const meta = (item) => [
  formatDay(item.starts_on) + (bloomlyDay(item.ends_on) > bloomlyDay(item.starts_on) ? ` – ${formatDay(item.ends_on)}` : ''),
  item.city,
  countryName(item.country_code)
].filter(Boolean).join(' · ')

async function load(next = 1) {
  const id = ++latest
  loading.value = true
  error.value = ''
  if (next === 1) {
    items.value = []
    total.value = 0
  }
  try {
    const data = await bloomlyApi.list({ scope: scope.value, q: query.value, page: next })
    if (id !== latest) return
    items.value = next === 1 ? data.events : [...items.value, ...data.events]
    page.value = next
    total.value = data.total
    hasMore.value = data.hasMore
  } catch (err) {
    if (id === latest) error.value = err.message
  } finally {
    if (id === latest) loading.value = false
  }
}

// Баннер копируем в своё хранилище; без него мероприятие всё равно можно создать
async function copyBanner(url) {
  const source = bannerProxyUrl(url)
  if (!source) return null
  try {
    const response = await fetch(source)
    if (!response.ok) throw new Error(`HTTP ${response.status}`)
    const blob = await response.blob()
    const extension = source.split('.').pop()
    return await mediaApi.uploadFile(new File([blob], `banner.${extension}`, { type: blob.type }), 'events/banners')
  } catch (err) {
    notify(`Баннер не скопирован: ${err.message}`, 'warning')
    return null
  }
}

async function pick(item) {
  if (picking.value) return
  picking.value = item.id
  try {
    const event = await bloomlyApi.get(item.slug || item.id)
    const banner = await copyBanner(event.banner_url)
    const values = { ...bloomlyToForm(event), meta_image: banner?.url || '' }
    // Окно закрыли, пока шла загрузка: форму не открываем и убираем скопированный файл
    if (!props.open) {
      if (banner) await mediaApi.deleteFile(banner.path)
      return
    }
    emit('picked', { values, files: banner ? [banner.path] : [] })
  } catch (err) {
    notify(`Не удалось получить мероприятие: ${err.message}`, 'error')
  } finally {
    picking.value = null
  }
}

watch(() => props.open, (isOpen) => { if (isOpen) load() })
watch(scope, () => load())
watch(query, () => {
  clearTimeout(timer)
  timer = setTimeout(load, 300)
})
onBeforeUnmount(() => clearTimeout(timer))
</script>
