<template>
  <!-- ===================== LIGHTBOX ===================== -->
  <Transition name="lb">
    <div
      v-if="lb"
      class="lb"
      role="dialog"
      aria-modal="true"
      @click.self="closeLightbox"
      @pointerdown="onLbDown"
      @pointerup="onLbUp"
    >
      <button class="lb-btn lb-close" aria-label="Закрыть" @click="closeLightbox">
        <font-awesome-icon :icon="['fas', 'times']" />
      </button>
      <button class="lb-btn lb-prev" aria-label="Назад" :disabled="lb.index === 0" @click="stepLightbox(-1)">
        <font-awesome-icon :icon="['fas', 'chevron-left']" />
      </button>
      <button
        class="lb-btn lb-next"
        aria-label="Вперёд"
        :disabled="lb.index === lb.list.length - 1"
        @click="stepLightbox(1)"
      >
        <font-awesome-icon :icon="['fas', 'chevron-right']" />
      </button>

      <figure class="lb-figure">
        <img :key="current.src" :src="current.src" :alt="current.title" class="lb-img" draggable="false" />
        <figcaption class="lb-cap">
          <strong>{{ current.title }}</strong>
          <span v-if="current.sub">{{ current.sub }}</span>
          <small>{{ lb.index + 1 }} / {{ lb.list.length }}</small>
        </figcaption>
      </figure>
    </div>
  </Transition>
</template>

<script setup>
// Полноэкранный просмотр для страниц-историй: родитель вызывает open(list, index).
// Слайд: { src, title, sub }.
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { setScrollLock } from '@/utils/scrollLock.js'

const SWIPE_PX = 60
const lockOwner = Symbol('storyLightbox')

const lb = ref(null)
const current = computed(() => lb.value?.list[lb.value.index])

function open(list, index) {
  lb.value = { list, index }
  setScrollLock(lockOwner, true)
}
function closeLightbox() {
  lb.value = null
  setScrollLock(lockOwner, false)
}
function stepLightbox(delta) {
  if (!lb.value) return
  const next = lb.value.index + delta
  if (next >= 0 && next < lb.value.list.length) lb.value.index = next
}

let downX = null
const onLbDown = (e) => { downX = e.clientX }
function onLbUp(e) {
  if (downX === null) return
  const dx = e.clientX - downX
  downX = null
  if (Math.abs(dx) > SWIPE_PX) stepLightbox(dx < 0 ? 1 : -1)
}
function onKey(e) {
  if (!lb.value) return
  if (e.key === 'Escape') closeLightbox()
  else if (e.key === 'ArrowLeft') stepLightbox(-1)
  else if (e.key === 'ArrowRight') stepLightbox(1)
}

onMounted(() => window.addEventListener('keydown', onKey))
onBeforeUnmount(() => {
  window.removeEventListener('keydown', onKey)
  setScrollLock(lockOwner, false)
})

defineExpose({ open })
</script>

<style scoped>
/* ===================== LIGHTBOX ===================== */
.lb {
  position: fixed;
  inset: 0;
  z-index: var(--z-overlay);
  display: grid;
  place-items: center;
  padding: 1rem;
  background: rgb(8 8 8 / 0.92);
  backdrop-filter: blur(14px);
  touch-action: pan-y;
}
.lb-figure {
  margin: 0;
  display: grid;
  gap: 1rem;
  justify-items: center;
  max-width: min(1100px, 100%);
}
.lb-img {
  max-width: 100%;
  max-height: 78vh;
  object-fit: contain;
  border-radius: var(--radius-md);
  box-shadow: 0 30px 90px rgb(0 0 0 / 0.7);
  animation: lbIn 0.45s var(--ease-out);
  user-select: none;
}
.lb-cap {
  display: flex;
  align-items: baseline;
  flex-wrap: wrap;
  justify-content: center;
  gap: 0.4rem 1rem;
  text-align: center;
}
.lb-cap span {
  color: var(--accent-orange);
}
.lb-cap small {
  color: var(--text-muted);
}
.lb-btn {
  position: absolute;
  width: 48px;
  height: 48px;
  display: grid;
  place-items: center;
  border-radius: 50%;
  border: 1px solid var(--border-color-strong);
  background: var(--surface-glass);
  color: var(--text-light);
  font-size: 1.05rem;
  cursor: pointer;
  transition: background 0.2s, transform 0.2s, opacity 0.2s;
}
.lb-btn:hover:not(:disabled) {
  background: rgb(var(--accent-orange-rgb) / 0.3);
  transform: scale(1.08);
}
.lb-btn:disabled {
  opacity: 0.25;
  cursor: default;
}
.lb-close {
  top: 1.2rem;
  right: 1.2rem;
}
.lb-prev {
  left: 1.2rem;
  top: 50%;
  margin-top: -24px;
}
.lb-next {
  right: 1.2rem;
  top: 50%;
  margin-top: -24px;
}
.lb-enter-active,
.lb-leave-active {
  transition: opacity 0.3s;
}
.lb-enter-from,
.lb-leave-to {
  opacity: 0;
}

@keyframes lbIn {
  from {
    opacity: 0;
    transform: scale(0.96);
  }
}

@media (max-width: 560px) {
  .lb-prev,
  .lb-next {
    top: auto;
    bottom: 1.2rem;
    margin-top: 0;
  }
  .lb-prev {
    left: calc(50% - 60px);
  }
  .lb-next {
    right: calc(50% - 60px);
  }
  .lb-figure {
    margin-bottom: 3.5rem;
  }
}

@media (prefers-reduced-motion: reduce) {
  .lb-img {
    animation: none;
  }
}
</style>
