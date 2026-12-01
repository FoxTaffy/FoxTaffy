<template>
  <!-- ===================== МАСОНРИ С АНИМИРОВАННОЙ ЗАГРУЗКОЙ ===================== -->
  <div ref="root">
    <div class="masonry" :aria-busy="loading || placed.length < items.length">
      <div v-for="(col, c) in columns" :key="c" class="masonry-col">
        <template v-for="t in col" :key="t.key">
          <button v-if="t.item" class="tile arrive" :style="{ aspectRatio: t.ratio }" @click="emit('open', t.index)">
            <img :src="t.item.src" :alt="t.item.title" />
            <span v-if="t.item.badge" class="tile-badge">{{ t.item.badge }}</span>
            <span class="tile-info">
              <strong>{{ t.item.title }}</strong>
              <em v-if="t.item.sub">{{ t.item.sub }}</em>
            </span>
          </button>
          <div v-else class="tile skeleton" :style="{ aspectRatio: t.ratio }" aria-hidden="true">
            <font-awesome-icon :icon="['fas', 'paw']" />
          </div>
        </template>
      </div>
    </div>
    <div ref="sentinel" aria-hidden="true"></div>
  </div>
</template>

<script setup>
// Арты грузятся порциями и появляются по одному, уже с известными пропорциями:
// плитка не меняет размер и колонку, страница не прыгает.
// Элемент: { src, title, sub, badge }. Список, дописанный в конец, не перерисовывает уже показанное. Клик по плитке — событие open(index).
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'

const props = defineProps({
  items: { type: Array, required: true },
  loading: { type: Boolean, default: false }
})
const emit = defineEmits(['open'])

const BATCH = 12
const AHEAD_PX = 1200
const SKELETON_RATIOS = [3 / 4, 1, 4 / 5, 3 / 4, 1, 4 / 3, 4 / 5, 1]

const root = ref(null)
const sentinel = ref(null)
const placed = ref([])
const pending = ref(8)
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
const narrow = window.matchMedia('(max-width: 960px)')
const columnCount = ref(narrow.matches ? 2 : 4)
const onNarrow = e => (columnCount.value = e.matches ? 2 : 4)
let run = 0 // растёт при смене списка и размонтировании: старая очередь останавливается
let fetching = false
let observer

// каждая следующая плитка встаёт в самую короткую колонку
const columns = computed(() => {
  const cols = Array.from({ length: columnCount.value }, () => ({ height: 0, items: [] }))
  const put = tile => {
    const col = cols.reduce((a, b) => (b.height < a.height ? b : a))
    col.items.push(tile)
    col.height += 1 / tile.ratio
  }
  placed.value.forEach(put)
  for (let n = 0; n < pending.value; n++) {
    put({ key: `skeleton-${n}`, ratio: SKELETON_RATIOS[n % SKELETON_RATIOS.length] })
  }
  return cols.map(c => c.items)
})

// пропорции картинки; зависшая или битая не должна держать очередь
const measure = src =>
  new Promise(resolve => {
    const img = new Image()
    const done = () => {
      clearTimeout(timer)
      resolve(img.naturalWidth ? img.naturalWidth / img.naturalHeight : 1)
    }
    const timer = setTimeout(done, 15000)
    img.onload = () => img.decode().then(done, done)
    img.onerror = done
    img.src = src
  })

// первая порция — как только показался блок, следующие — у конца сетки
const nearEnd = () => {
  const el = placed.value.length ? sentinel.value : root.value
  return !!el && el.getBoundingClientRect().top < window.innerHeight + AHEAD_PX
}

async function showMore() {
  if (fetching || props.loading) return
  fetching = true
  const mine = run
  while (placed.value.length < props.items.length && nearEnd()) {
    const start = placed.value.length
    const batch = props.items.slice(start, start + BATCH)
    pending.value = batch.length
    const ratios = batch.map(item => measure(item.src))
    for (const [n, item] of batch.entries()) {
      const ratio = await ratios[n]
      if (mine !== run) return
      placed.value.push({ key: `${start + n}-${item.src}`, item, index: start + n, ratio })
      pending.value--
      if (!reduceMotion) await new Promise(r => setTimeout(r, 35))
    }
    await nextTick()
    if (mine !== run) return
  }
  fetching = false
}

watch(
  () => [props.items, props.loading],
  () => {
    // «Загрузить ещё»: начало списка то же — только продолжаем очередь
    const appended = !props.loading && placed.value.length &&
      placed.value.every((tile, i) => props.items[i]?.src === tile.item.src)
    if (appended) {
      placed.value.forEach((tile, i) => { tile.item = props.items[i] })
      showMore()
      return
    }
    run++
    fetching = false
    placed.value = []
    pending.value = props.loading ? 8 : Math.min(BATCH, props.items.length)
    showMore()
  },
  { flush: 'post' }
)

onMounted(() => {
  narrow.addEventListener('change', onNarrow)
  observer = new IntersectionObserver(entries => entries.some(en => en.isIntersecting) && showMore(), {
    rootMargin: `0px 0px ${AHEAD_PX}px 0px`
  })
  observer.observe(root.value)
  observer.observe(sentinel.value)
  if (!props.loading) {
    pending.value = Math.min(BATCH, props.items.length)
    showMore()
  }
})

onBeforeUnmount(() => {
  run++
  observer?.disconnect()
  narrow.removeEventListener('change', onNarrow)
})
</script>

<style scoped>
.masonry {
  display: flex;
  align-items: flex-start;
  gap: 1rem;
}
.masonry-col {
  flex: 1;
  min-width: 0;
}
/* aspect-ratio и absolute у img приходят из .tile в styles/ (квадраты админки) */
.tile {
  position: relative;
  display: block;
  width: 100%;
  margin: 0 0 1rem;
  padding: 0;
  border: 1px solid var(--border-color);
  border-radius: var(--radius-md);
  overflow: hidden;
  background: var(--card-bg);
  cursor: zoom-in;
  color: inherit;
  font: inherit;
  text-align: left;
}
.tile img {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
  transition: transform 0.8s var(--ease-out);
}
.tile:hover img {
  transform: scale(1.06);
}
.tile::after {
  content: '';
  position: absolute;
  inset: 0;
  border-radius: inherit;
  box-shadow: inset 0 0 0 1px transparent;
  transition: box-shadow 0.3s;
  pointer-events: none;
}
.tile:hover::after {
  box-shadow: inset 0 0 0 2px rgb(var(--accent-orange-rgb) / 0.7);
}
.tile-info {
  position: absolute;
  inset: auto 0 0 0;
  display: grid;
  gap: 0.15rem;
  padding: 2.5rem 1rem 0.9rem;
  background: linear-gradient(to top, rgb(0 0 0 / 0.82), transparent);
  opacity: 0;
  transform: translateY(8px);
  transition: opacity 0.3s, transform 0.3s var(--ease-out);
}
.tile:hover .tile-info,
.tile:focus-visible .tile-info {
  opacity: 1;
  transform: none;
}
.tile-badge {
  position: absolute;
  top: 0.6rem;
  right: 0.6rem;
  padding: 0.2rem 0.6rem;
  border-radius: var(--radius-pill);
  background: rgb(200 50 50 / 0.9);
  font-size: 0.72rem;
  font-weight: 800;
}
.tile-info em {
  font-size: 0.82rem;
  font-style: normal;
  color: var(--accent-orange);
}

/* появление: арт всплывает из размытия, по нему пробегает блик */
.arrive {
  animation: arrive 0.8s var(--ease-out) backwards;
}
.arrive::before {
  content: '';
  position: absolute;
  z-index: 1;
  inset: 0;
  background: linear-gradient(115deg, transparent 35%, rgb(255 255 255 / 0.35) 50%, transparent 65%);
  transform: translateX(-110%);
  animation: glint 0.9s ease-out 0.25s;
  pointer-events: none;
}
.skeleton {
  display: grid;
  place-items: center;
  cursor: default;
  font-size: 2rem;
  color: rgb(var(--accent-orange-rgb) / 0.45);
  border: 0;
  background: linear-gradient(100deg, #1c1a18 30%, #2b231c 45%, #1f2a22 55%, #1c1a18 70%);
  background-size: 250% 100%;
  animation: shimmer 1.6s linear infinite;
}
.skeleton svg {
  animation: paw 1.6s ease-in-out infinite;
}

@keyframes shimmer {
  from {
    background-position: 100% 0;
  }
  to {
    background-position: -150% 0;
  }
}
@keyframes arrive {
  from {
    opacity: 0;
    transform: translateY(28px) scale(0.94);
    filter: blur(12px);
  }
}
@keyframes glint {
  to {
    transform: translateX(110%);
  }
}
@keyframes paw {
  50% {
    transform: scale(1.18) rotate(-8deg);
    opacity: 0.5;
  }
}

@media (max-width: 560px) {
  .masonry {
    gap: 0.7rem;
  }
  .tile {
    margin-bottom: 0.7rem;
  }
}
@media (prefers-reduced-motion: reduce) {
  .arrive,
  .arrive::before,
  .skeleton,
  .skeleton svg {
    animation: none;
  }
}
</style>
