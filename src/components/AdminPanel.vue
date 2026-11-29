<template>
  <AdminShell :title="view.title" :current="activeTab" :counts="counts" @ready="catalog.load()">
    <template #head-actions>
      <button type="button" class="icon-btn" title="Обновить данные" aria-label="Обновить данные" :disabled="catalog.loading.value" @click="refresh">
        <span v-if="catalog.loading.value" class="spinner spinner-sm"></span>
        <span v-else><i class="fas fa-sync-alt"></i></span>
      </button>
    </template>

    <div v-if="catalog.loading.value && !catalog.arts.value.length" class="state-box" aria-busy="true">
      <div class="spinner"></div>
      <p>Загружаем каталог…</p>
    </div>

    <KeepAlive v-else include="AddArtTab">
      <component :is="view.component" v-bind="view.props" @open="focusTab" @dirty="draftDirty = $event" @added="openTab('gallery')" />
    </KeepAlive>
  </AdminShell>
</template>

<script setup>
import { computed, provide, ref } from 'vue'
import { onBeforeRouteLeave, useRoute, useRouter } from 'vue-router'
import { CATALOG_KEY, useAdminCatalog } from '@/composables/useAdminCatalog.js'
import { notify } from '@/composables/useAdminNotify.js'
import AddArtTab from './admin/AddArtTab.vue'
import AdminShell from './admin/AdminShell.vue'
import DashboardTab from './admin/DashboardTab.vue'
import EntityTab from './admin/EntityTab.vue'
import GalleryTab from './admin/GalleryTab.vue'

const catalog = useAdminCatalog(notify)
provide(CATALOG_KEY, catalog)

const route = useRoute()
const router = useRouter()
const draftDirty = ref(false)

const VIEWS = {
  dashboard: { component: DashboardTab, title: 'Обзор' },
  'add-art': { component: AddArtTab, title: 'Добавить арт' },
  gallery: { component: GalleryTab, title: 'Арты' },
  artists: { component: EntityTab, props: { kind: 'artist' }, title: 'Художники' },
  tags: { component: EntityTab, props: { kind: 'tag' }, title: 'Теги' },
  characters: { component: EntityTab, props: { kind: 'character' }, title: 'Персонажи' }
}

// Раздел хранится в ?tab=: переживает перезагрузку, работают «назад» и ссылки из меню
const activeTab = computed(() => (Object.hasOwn(VIEWS, route.query.tab) ? route.query.tab : 'dashboard'))
const openTab = (id) => router.push({ path: '/admin', query: id === 'dashboard' ? {} : { tab: id } })

const view = computed(() => VIEWS[activeTab.value])

const counts = computed(() => ({
  gallery: catalog.stats.value.arts,
  artists: catalog.stats.value.artists,
  tags: catalog.stats.value.tags,
  characters: catalog.stats.value.characters
}))

function focusTab(tab, filter) {
  const key = tab === 'gallery' ? 'gallery' : { artists: 'artist', tags: 'tag', characters: 'character' }[tab]
  if (key && filter) catalog.filters[key] = filter
  openTab(tab)
}

async function refresh() {
  await catalog.load({ silent: false })
  if (!catalog.error.value) notify('Данные обновлены', 'success')
}

onBeforeRouteLeave(() => !draftDirty.value || window.confirm('Форма добавления арта не отправлена. Уйти и потерять введённые данные?'))
</script>
