<template>
  <div v-if="checking" class="login"><div class="spinner" role="status" aria-label="Проверка сессии"></div></div>

  <div v-if="entered" class="console" :inert="!authenticated">
    <header class="console-bar">
      <strong class="console-brand">Fox Taffy</strong>

      <nav ref="menu" class="console-nav" aria-label="Разделы админки">
        <router-link
          v-for="item in NAV"
          :key="item.id"
          :to="item.to"
          class="nav-pill"
          :class="{ active: current === item.id }"
          :aria-current="current === item.id ? 'page' : undefined"
        >
          {{ item.name }}
          <small v-if="counts[item.id]">{{ counts[item.id] }}</small>
        </router-link>
      </nav>

      <div class="console-tools">
        <slot name="head-actions" />
        <router-link :to="{ path: '/admin', query: { tab: 'add-art' } }" class="btn btn-primary" aria-label="Добавить арт">
          <i class="fas fa-plus"></i><span>Добавить арт</span>
        </router-link>
        <router-link to="/" class="icon-btn" title="На сайт" aria-label="На сайт"><i class="fas fa-home"></i></router-link>
        <button type="button" class="icon-btn" title="Выйти" aria-label="Выйти" @click="logout"><i class="fas fa-sign-out-alt"></i></button>
      </div>
    </header>

    <main class="console-body">
      <h1 class="sr-only">{{ title }}</h1>
      <slot />
    </main>
  </div>

  <!-- Поверх окон: после истечения сессии заполненные формы остаются под экраном входа -->
  <Teleport to="body" :disabled="!entered">
    <div v-if="!checking && !authenticated" class="login" :class="{ 'is-over': entered }">
      <form class="card login-card" @submit.prevent="login">
        <div>
          <h1>Fox Taffy</h1>
          <p class="text-muted">Вход в админку</p>
        </div>

        <label class="field">
          <i class="fas fa-key"></i>
          <input v-model="code" type="password" placeholder="Код доступа" autocomplete="current-password" aria-label="Код доступа" autofocus>
        </label>

        <p v-if="error" class="alert-error" role="alert"><i class="fas fa-exclamation-triangle"></i>{{ error }}</p>

        <button type="submit" class="btn btn-primary" :disabled="!code.trim() || busy">
          <span v-if="busy" class="spinner spinner-sm"></span>
          <span v-else><i class="fas fa-sign-in-alt"></i></span>
          Войти
        </button>
        <router-link to="/" class="btn"><i class="fas fa-arrow-left"></i> На главную</router-link>
      </form>
    </div>
  </Teleport>

  <Teleport to="body">
    <div class="toast-stack" aria-live="polite">
      <Transition name="toast">
        <div v-if="toast.show" :key="toast.id" class="toast" :class="`is-${toast.type}`" role="status">
          <i :class="TOAST_ICONS[toast.type] || TOAST_ICONS.info"></i>
          <span class="grow">{{ toast.message }}</span>
          <button type="button" class="icon-btn icon-btn-sm" aria-label="Закрыть уведомление" @click="hideToast"><i class="fas fa-times"></i></button>
        </div>
      </Transition>
    </div>
  </Teleport>
</template>

<script setup>
import { nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useAdminSession } from '@/composables/useAdminSession.js'
import { hideToast, notify, toast } from '@/composables/useAdminNotify.js'

const props = defineProps({
  title: { type: String, required: true },
  // id активного пункта меню
  current: { type: String, required: true },
  // { id пункта: число записей }
  counts: { type: Object, default: () => ({}) }
})
const emit = defineEmits(['ready'])

// Одно меню на обе админки: из мероприятий можно сразу перейти в любой раздел галереи
const tab = (id) => ({ path: '/admin', query: { tab: id } })
const NAV = [
  { id: 'dashboard', name: 'Обзор', to: '/admin' },
  { id: 'gallery', name: 'Арты', to: tab('gallery') },
  { id: 'artists', name: 'Художники', to: tab('artists') },
  { id: 'tags', name: 'Теги', to: tab('tags') },
  { id: 'characters', name: 'Персонажи', to: tab('characters') },
  { id: 'events', name: 'Мероприятия', to: '/events/admin' }
]

const TOAST_ICONS = {
  success: 'fas fa-check-circle',
  error: 'fas fa-exclamation-circle',
  warning: 'fas fa-exclamation-triangle',
  info: 'fas fa-info-circle'
}

const { authenticated, entered, checking, busy, code, error, login, logout } =
  useAdminSession({ onExpired: () => notify('Сессия истекла, войдите снова', 'warning') })

// Класс на <html>, чтобы тема доставала и до окон и тостов, вынесенных в <body>.
// При переходе между админками старая оболочка снимается раньше, чем монтируется новая.
onMounted(() => document.documentElement.classList.add('is-admin'))
onBeforeUnmount(() => document.documentElement.classList.remove('is-admin'))

// На телефоне меню — горизонтальная лента: активный пункт должен быть на виду
const menu = ref(null)
watch([menu, () => props.current], async () => {
  await nextTick()
  const link = menu.value?.querySelector('.nav-pill.active')
  if (link) menu.value.scrollLeft = link.offsetLeft - menu.value.offsetLeft - (menu.value.clientWidth - link.offsetWidth) / 2
})

// Данные страницы загружаются только после входа
watch(authenticated, (value) => { if (value) emit('ready') })
</script>
