<template>
  <section id="gallery" class="section">
    <div class="wrap">
      <div class="gallery-head">
        <div>
          <p class="eyebrow reveal">{{ loading ? 'Загружаем воспоминания…' : `${photos.length} ${pluralize(photos.length, ['воспоминание', 'воспоминания', 'воспоминаний'])}` }}</p>
          <h2 class="section-title reveal">Галерея <span class="grad-text">воспоминаний</span></h2>
        </div>
        <router-link to="/gallery" class="btn btn-ghost reveal">
          <font-awesome-icon :icon="['fas', 'images']" />
          Полная галерея
        </router-link>
      </div>

      <ArtMasonry :items="tiles" :loading="loading" @open="i => $emit('open', slides, i)" />

      <p v-if="error && !loading" class="gallery-note">
        <font-awesome-icon :icon="['fas', 'info-circle']" />
        Показываем избранные кадры: {{ error === 'empty' ? 'в базе пока нет артов с Felix.' : 'галерею сейчас не удалось загрузить.' }}
      </p>
    </div>
  </section>
</template>

<script setup>
import { computed } from 'vue'
import ArtMasonry from '@/components/ui/ArtMasonry.vue'
import { pluralize } from '@/utils/format'

const props = defineProps({
  // { src, full, title, caption }
  photos: { type: Array, required: true },
  loading: { type: Boolean, required: true },
  // null — арты из базы; 'empty' или 'error' — показана запасная подборка
  error: { type: String, default: null }
})
defineEmits(['open'])

const tiles = computed(() => props.photos.map(p => ({ src: p.src, title: p.title })))
const slides = computed(() =>
  props.photos.map(p => ({ src: p.full || p.src, title: p.title, sub: p.caption !== p.title ? p.caption : '' }))
)
</script>

<style scoped>
.gallery-head {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  justify-content: space-between;
  gap: 1rem;
  margin-bottom: 2.5rem;
}
.gallery-head .section-title {
  margin: 0;
}
.gallery-note {
  margin: 1rem 0 0;
  text-align: center;
  font-size: 0.88rem;
  color: var(--text-muted);
}
</style>
