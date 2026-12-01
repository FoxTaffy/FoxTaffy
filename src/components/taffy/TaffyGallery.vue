<template>
  <section id="gallery" class="section gallery">
    <div class="wrap">
      <div class="gallery-head">
        <div>
          <p class="eyebrow reveal">Арты</p>
          <h2 class="section-title reveal">Taffy <span class="grad-text">глазами художников</span></h2>
        </div>
        <router-link to="/gallery" class="btn btn-ghost reveal">
          Вся галерея
          <font-awesome-icon :icon="['fas', 'arrow-right']" />
        </router-link>
      </div>

      <ArtMasonry
        v-if="loading || arts.length"
        :items="tiles"
        :loading="loading"
        @open="i => $emit('open', slides, i)"
      />

      <div v-else class="gallery-empty">
        <font-awesome-icon :icon="['fas', 'folder-open']" />
        <p>Пока нет артов с персонажем Taffy</p>
      </div>
    </div>
  </section>
</template>

<script setup>
import { computed } from 'vue'
import ArtMasonry from '@/components/ui/ArtMasonry.vue'

const props = defineProps({
  arts: { type: Array, required: true },
  loading: { type: Boolean, required: true }
})
defineEmits(['open'])

const tiles = computed(() =>
  props.arts.map(a => ({ src: a.thumbnail_url || a.image_url, title: a.title, sub: a.artist_name }))
)
const slides = computed(() =>
  props.arts.map(a => ({ src: a.image_url, title: a.title, sub: a.artist_name ? `Автор: ${a.artist_name}` : '' }))
)
</script>

<style scoped>
.section.gallery {
  background: linear-gradient(180deg, var(--bg-darker), #181512 40%, var(--bg-darker));
}
.gallery-head {
  display: flex;
  justify-content: space-between;
  align-items: flex-end;
  flex-wrap: wrap;
  gap: 1rem;
  margin-bottom: 0.5rem;
}
.gallery-empty {
  padding: 4rem 1rem;
  text-align: center;
  color: var(--text-muted);
  font-size: 1.1rem;
}
.gallery-empty svg {
  font-size: 2.6rem;
  margin-bottom: 0.8rem;
  opacity: 0.5;
}
</style>
