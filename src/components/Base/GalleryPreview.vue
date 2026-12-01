<template>
  <!-- Витрина галереи внутри блока референса: одна бегущая лента вместо большой мозаики -->
  <div class="gallery-preview" id="gallery">
    <div class="gallery-head">
      <div>
        <h3>Галерея артов</h3>
        <p>{{ total ? `${total} ${pluralize(total, ['арт', 'арта', 'артов'])} от разных художников` : 'Заказные арты от разных художников' }}</p>
      </div>
      <router-link to="/gallery" class="btn btn-primary">
        <i class="fas fa-images"></i>
        <span>Вся галерея</span>
        <i class="fas fa-arrow-right"></i>
      </router-link>
    </div>

    <div v-if="loading || tiles.length" class="gallery-strip" :aria-busy="loading">
      <div class="gallery-track" :class="{ 'is-moving': !loading }">
        <template v-if="loading">
          <span v-for="i in 6" :key="i" class="gallery-card"></span>
        </template>
        <!-- две одинаковые половины: сдвиг на -50% совпадает с началом; вторая скрыта от клавиатуры и читалок -->
        <router-link
          v-for="(art, index) in loop"
          v-else
          :key="index"
          to="/gallery"
          class="gallery-card"
          :aria-hidden="index >= tiles.length || undefined"
          :tabindex="index >= tiles.length ? -1 : undefined"
          :aria-label="`Открыть галерею: ${art.title || 'арт без названия'}`"
        >
          <img :src="art.thumbnail_url || art.image_url" :alt="art.title || ''" loading="lazy" decoding="async">
        </router-link>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import { furryApi } from '@/api'
import { pluralize } from '@/utils/format'

const TILE_COUNT = 14 // половина ленты шире блока
// Остаются в галерее, но в плитке на главной смотрятся неудачно
const HIDDEN_FROM_PREVIEW = new Set([
  '9fa9281d-1d24-40b7-bfc5-bdf032e84056' // «Тэффи без сюрприза»
])

const tiles = ref([])
const total = ref(0)
const loading = ref(true)
const loop = computed(() => [...tiles.value, ...tiles.value])

onMounted(async () => {
  try {
    // Только SFW; limit: 0 — все арты, чтобы показать честное количество
    const arts = await furryApi.getFurryArts({ showNsfw: false, sort: 'newest', limit: 0 })
    total.value = arts.length
    tiles.value = arts.filter(art => !HIDDEN_FROM_PREVIEW.has(art.id)).slice(0, TILE_COUNT)
  } catch (error) {
    // Без превью секция остаётся: кнопка в галерею работает всегда
    console.warn('Не удалось загрузить превью галереи:', error)
  } finally {
    loading.value = false
  }
})
</script>

<style scoped>
.gallery-preview {
  margin-top: 2rem;
  padding-top: 1.5rem;
  border-top: var(--border-subtle);
}

.gallery-head {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem 1rem;
  margin-bottom: 0.5rem;
}

.gallery-head h3 { margin: 0; font-size: 1.35rem; }
.gallery-head p { margin: 0; color: var(--text-muted); font-size: 0.92rem; }

.gallery-strip {
  overflow: hidden;
  padding: 0.9rem 0;
  mask-image: linear-gradient(90deg, transparent, #000 7%, #000 93%, transparent);
}

.gallery-track {
  display: flex;
  width: max-content;
}

.gallery-track.is-moving { animation: gallery-run 70s linear infinite; }
.gallery-strip:hover .gallery-track,
.gallery-strip:focus-within .gallery-track { animation-play-state: paused; }

.gallery-card {
  position: relative;
  flex: none;
  width: 136px;
  height: 168px;
  margin-right: 0.75rem;
  overflow: hidden;
  border: 3px solid #f4efe8;
  border-radius: var(--radius-md);
  background: var(--surface-glass);
  box-shadow: 0 10px 22px rgb(0 0 0 / 0.35);
  transform: rotate(-2.5deg);
  transition: transform 0.3s var(--ease-out);
}

.gallery-card:nth-child(even) { transform: rotate(2.5deg) translateY(4px); }
a.gallery-card:hover,
a.gallery-card:focus-visible { z-index: 1; transform: rotate(0) scale(1.08); }

.gallery-card img {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: top; /* обрезка не должна терять головы */
}

@keyframes gallery-run {
  to { transform: translateX(-50%); }
}

@media (max-width: 640px) {
  .gallery-card { width: 108px; height: 136px; }
  .gallery-head .btn { width: 100%; }
}

@media (prefers-reduced-motion: reduce) {
  .gallery-strip { overflow-x: auto; }
  .gallery-track.is-moving { animation: none; }
}
</style>
