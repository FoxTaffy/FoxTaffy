<template>
  <!-- Витрина галереи внутри блока референса: заметный вход на отдельную страницу -->
  <div class="gallery-preview" id="gallery">
    <h3 class="gallery-title">Галерея артов</h3>
    <p class="gallery-lead">Заказные арты с Fox Taffy от разных художников.</p>

    <div v-if="loading || tiles.length" class="gallery-mosaic" :aria-busy="loading">
      <template v-if="loading">
        <span v-for="i in TILE_COUNT" :key="i" class="gallery-tile"></span>
      </template>
      <router-link
        v-for="(art, index) in tiles"
        v-else
        :key="art.id"
        to="/gallery"
        class="gallery-tile"
        :aria-label="`Открыть галерею: ${art.title || 'арт без названия'}`"
      >
        <!-- Крупной плитке миниатюры не хватает по разрешению -->
        <img :src="index === 0 ? art.image_url : art.thumbnail_url" :alt="art.title || ''" loading="lazy" decoding="async">
      </router-link>
    </div>

    <router-link to="/gallery" class="btn btn-primary gallery-open">
      <i class="fas fa-images"></i>
      <span>{{ total ? `Смотреть всю галерею · ${total}` : 'Смотреть всю галерею' }}</span>
      <i class="fas fa-arrow-right"></i>
    </router-link>
  </div>
</template>

<script setup>
import { onMounted, ref } from 'vue'
import { furryApi } from '@/api'

const TILE_COUNT = 5 // крупная плитка 2×2 и четыре обычных
// Остаются в галерее, но в квадратной плитке на главной смотрятся неудачно
const HIDDEN_FROM_PREVIEW = new Set([
  '9fa9281d-1d24-40b7-bfc5-bdf032e84056' // «Тэффи без сюрприза»
])

const tiles = ref([])
const total = ref(0)
const loading = ref(true)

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

.gallery-title {
  margin-bottom: 0.35rem;
  font-size: 1.35rem;
}

.gallery-lead {
  margin-bottom: 1.5rem;
  color: var(--text-muted);
  line-height: 1.6;
}

.gallery-mosaic {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 0.75rem;
  margin-bottom: 1.25rem;
}

.gallery-tile {
  position: relative;
  aspect-ratio: 1;
  overflow: hidden;
  border: var(--border-subtle);
  border-radius: var(--radius-md);
  background: var(--surface-glass);
}

.gallery-tile:first-child {
  grid-column: span 2;
  grid-row: span 2;
}

.gallery-tile img {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: top; /* квадратная обрезка не должна терять головы */
  transition: transform 0.4s var(--ease-out);
}

a.gallery-tile:hover img,
a.gallery-tile:focus-visible img {
  transform: scale(1.05);
}

.gallery-open {
  display: flex;
  padding-block: 1rem;
  font-size: 1.1rem;
}

@media (max-width: 640px) {
  .gallery-mosaic {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 0.5rem;
  }
}
</style>
