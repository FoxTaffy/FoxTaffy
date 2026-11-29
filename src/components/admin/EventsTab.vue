<template>
  <section class="deck">
    <div class="deck-side">
      <div v-if="needReview.length" class="hero-card">
        <b>{{ needReview.length }}</b>
        <p>ждут обзора</p>
        <div class="hero-list">
          <button v-for="event in needReview.slice(0, 5)" :key="event.id" type="button" class="btn" @click="edit(event, 'review')">{{ event.name }}</button>
        </div>
      </div>

      <div class="num-grid">
        <div v-for="tile in tiles" :key="tile.label" class="num"><b>{{ tile.value }}</b><span>{{ tile.label }}</span></div>
      </div>

      <button type="button" class="btn btn-primary" @click="wizard.openFor()"><i class="fas fa-plus"></i> Создать мероприятие</button>
      <button type="button" class="btn" @click="bloomlyOpen = true"><i class="fas fa-calendar-plus"></i> Взять из Bloomly</button>

      <label class="field">
        <i class="fas fa-search"></i>
        <input v-model="state.q" type="search" placeholder="Название, город…" aria-label="Поиск мероприятий">
        <button v-if="state.q" type="button" class="icon-btn" aria-label="Очистить поиск" @click="state.q = ''"><i class="fas fa-times"></i></button>
      </label>
      <label class="field">
        <i class="fas fa-sort"></i>
        <select v-model="state.sort" aria-label="Сортировка">
          <option v-for="(sort, key) in SORTS" :key="key" :value="key">{{ sort.label }}</option>
        </select>
      </label>
      <div class="filter-list" role="tablist">
        <button
          v-for="tab in tabs"
          :key="tab.key"
          type="button"
          class="filter"
          :class="{ active: state.filter === tab.key }"
          role="tab"
          :aria-selected="state.filter === tab.key"
          @click="state.filter = tab.key"
        >
          {{ tab.label }} <small>{{ tab.count }}</small>
        </button>
      </div>
    </div>

    <div class="deck-main">
      <div v-if="loading" class="state-box" aria-busy="true"><div class="spinner"></div></div>

      <div v-else-if="error" class="state-box" role="alert">
        <i class="fas fa-exclamation-triangle"></i>
        <h3>Не удалось загрузить</h3>
        <p>{{ error }}</p>
        <button type="button" class="btn btn-primary" @click="load()"><i class="fas fa-redo"></i> Повторить</button>
      </div>

      <div v-else-if="!filtered.length" class="state-box">
        <i class="fas fa-calendar-times"></i>
        <h3>Мероприятия не найдены</h3>
        <p>{{ state.q || state.filter !== 'all' ? 'Измените поиск или фильтр.' : 'Создайте первое мероприятие.' }}</p>
      </div>

      <div v-else class="mosaic is-wide">
        <article v-for="event in filtered" :key="event.id" class="event-tile">
          <button type="button" class="tile" :aria-label="`Изменить ${event.name}`" @click="edit(event)">
            <img v-if="cover(event)" :key="cover(event)" :src="cover(event)" alt="" loading="lazy" @error="broken.add(cover(event))">
            <span v-if="overallRating(event)" class="corner-tr status-pill is-gold"><i class="fas fa-star"></i>{{ overallRating(event).toFixed(1) }}</span>
            <span class="tile-caption">
              <b>{{ event.name }}</b>
              <small>{{ [formatDay(event.event_date), event.city || event.location].filter(Boolean).join(' · ') }}</small>
            </span>
          </button>

          <div class="event-info">
            <div class="row">
              <span class="cell-pills grow">
                <span v-for="key in parseAttendance(event.attendance_status)" :key="key" class="status-pill" :class="`is-${ATTENDANCE[key].tone}`">{{ ATTENDANCE[key].label }}</span>
              </span>
              <span class="entity-actions">
                <router-link :to="`/events/${event.slug}`" class="icon-btn icon-btn-sm" target="_blank" aria-label="Открыть на сайте"><i class="fas fa-external-link-alt"></i></router-link>
                <button type="button" class="icon-btn icon-btn-sm" aria-label="Дублировать как шаблон" @click="wizard.openCopy(event)"><i class="fas fa-copy"></i></button>
                <button type="button" class="icon-btn icon-btn-sm is-danger" aria-label="Удалить" @click="pendingDelete = event"><i class="fas fa-trash"></i></button>
              </span>
            </div>
            <div class="row">
              <progress class="meter grow" :value="completeness.get(event.id).score" max="100"></progress>
              <small>{{ completeness.get(event.id).score }}%</small>
            </div>
            <span v-if="completeness.get(event.id).missing.length" class="cell-pills">
              <button v-for="item in completeness.get(event.id).missing" :key="item.key" type="button" class="link-btn is-muted" @click="edit(event, item.step)">+ {{ item.label }}</button>
            </span>
          </div>
        </article>
      </div>
    </div>

    <BloomlyPicker :open="bloomlyOpen" :existing="events" @close="bloomlyOpen = false" @picked="fromBloomly" />

    <EventWizard :wizard="wizard" @saved="onSaved" />

    <ConfirmDialog
      :open="!!pendingDelete"
      title="Удалить мероприятие?"
      :message="pendingDelete ? `«${pendingDelete.name}» будет удалено вместе с покупками, фотографиями и файлами в хранилище. Это нельзя отменить.` : ''"
      confirm-text="Удалить"
      danger
      :busy="deleting"
      @confirm="confirmDelete"
      @cancel="pendingDelete = null"
    />
  </section>
</template>

<script setup>
import { computed, onMounted, reactive, ref, watch } from 'vue'
import { notify } from '@/composables/useAdminNotify.js'
import { useEventForm } from '@/composables/useEventForm.js'
import { useEventsAdmin } from '@/composables/useEventsAdmin.js'
import { ATTENDANCE, EVENT_TYPES, eventImage, overallRating, parseAttendance, toLocalDay } from '@/utils/eventUtils.js'
import ConfirmDialog from './ConfirmDialog.vue'
import BloomlyPicker from './events/BloomlyPicker.vue'
import EventWizard from './events/EventWizard.vue'

const { events, state, loading, error, stats, needReview, completeness, averageCompleteness, tabs, filtered, load, remove, SORTS } = useEventsAdmin(notify)
const wizard = useEventForm(notify)

const bloomlyOpen = ref(false)
const pendingDelete = ref(null)
const deleting = ref(false)

const tiles = computed(() => [
  { label: 'всего', value: stats.value.total },
  { label: 'впереди', value: stats.value.upcoming },
  { label: 'прошло', value: stats.value.completed },
  { label: 'заполнено', value: `${averageCompleteness.value}%` }
])

const edit = (event, step) => wizard.openFor(event, step)
// Баннер, а если файла нет — логотип: часть старых файлов утеряна
const broken = reactive(new Set())
const cover = (event) => [event.meta_image, eventImage(event)].find(url => url && !broken.has(url))
const formatDay = (value) => (value ? toLocalDay(value).toLocaleDateString('ru-RU', { day: 'numeric', month: 'short', year: 'numeric' }) : '—')

function fromBloomly({ values, files }) {
  bloomlyOpen.value = false
  wizard.openDraft(values, files)
}

// Перечитываем после любого закрытия: при частичном сбое событие уже могло измениться
watch(() => wizard.open.value, (isOpen) => { if (!isOpen) load({ silent: true }) })

function onSaved(saved) {
  notify(`Мероприятие «${saved.name}» сохранено`, 'success')
}

async function confirmDelete() {
  deleting.value = true
  if (await remove(pendingDelete.value)) pendingDelete.value = null
  deleting.value = false
}

onMounted(load)
</script>
