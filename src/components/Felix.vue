<template>
  <div ref="root" class="story-page felix" :class="{ 'is-ready': ready }">
    <!-- Боковая навигация по главам -->
    <nav class="rail" aria-label="Разделы">
      <button
        v-for="item in navigationItems"
        :key="item.id"
        class="rail-item"
        :class="{ active: activeSection === item.id }"
        :title="item.label"
        @click="scrollToId(item.id)"
      >
        <span class="rail-label">{{ item.label }}</span>
        <span class="rail-dot"><font-awesome-icon :icon="iconPair(item.icon)" /></span>
      </button>
    </nav>

    <FelixHero :arts="photos.map(p => p.src)" />

    <main>
      <FelixMoments />
      <FelixTravels @open="openLightbox" />
      <FelixFelly @open="openLightbox" />
      <FelixGallery :photos="photos" :loading="loading" :error="galleryError" @open="openLightbox" />
      <FelixFacts />
      <FelixLetter />
    </main>

    <footer class="footer">
      <div class="wrap footer-in">
        <span>© {{ currentYear }} Fox Taffy · <a href="https://foxtaffy.gay" target="_blank" rel="noopener noreferrer">FoxTaffy.gay</a> · v.3.0</span>
        <span class="footer-sub">Сделано с любовью для лучшего человека в моей жизни 💕</span>
      </div>
    </footer>

    <StoryLightbox ref="lightbox" />
  </div>
</template>

<script setup>
// Страница о Felix: боковая навигация, галерея воспоминаний и разделы из components/felix/
import './story/story.css'
import './felix/felix.css'
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { furryApi } from '@/api'
import StoryLightbox from '@/components/ui/StoryLightbox.vue'
import FelixFacts from './felix/FelixFacts.vue'
import FelixFelly from './felix/FelixFelly.vue'
import FelixGallery from './felix/FelixGallery.vue'
import FelixHero from './felix/FelixHero.vue'
import FelixLetter from './felix/FelixLetter.vue'
import FelixMoments from './felix/FelixMoments.vue'
import FelixTravels from './felix/FelixTravels.vue'
import { scrollToId, useReveal } from '@/composables/useStoryPage'
import { navItems as navigationItems, fallbackArts, seo } from '@/data/felix'
import FelixImage from '@/assets/Felix/Felix.jpg'
import { iconPair } from '@/utils/icon'
import { SITE_ORIGIN, updateMetaTags } from '@/utils/meta'

const root = ref(null)
const { ready, observeReveals } = useReveal(root)
const currentYear = new Date().getFullYear()

const lightbox = ref(null)
const openLightbox = (list, index) => lightbox.value.open(list, index)

// ── Галерея воспоминаний: она же наполняет ленту первого экрана ──
const photos = ref([])
const loading = ref(true)
const galleryError = ref(null)

async function loadGallery() {
  try {
    const all = await furryApi.getFurryArts({ limit: 500, showNsfw: false, sort: 'newest' })
    const arts = all.filter(
      a =>
        (a.characters || []).some(c => c.name?.toLowerCase().includes('felix')) ||
        (a.tags || []).some(t => t.toLowerCase() === 'felix')
    )
    if (arts.length) {
      return arts.map(a => ({
        src: a.thumbnail_url || a.image_url,
        full: a.image_url,
        title: a.title || 'Арт без названия',
        caption: a.title || ''
      }))
    }
    galleryError.value = 'empty'
  } catch (e) {
    console.error('Не удалось загрузить галерею Felix:', e)
    galleryError.value = 'error'
  }
  return fallbackArts.map(a => ({ src: a.src, full: a.full, title: a.title, caption: '' }))
}

// ── Боковая навигация: подсвечивает раздел в середине экрана ──
const activeSection = ref('beginning')
let sectionObserver

onMounted(async () => {
  updateMetaTags({
    title: seo.title,
    description: seo.description,
    image: new URL(FelixImage, SITE_ORIGIN).href,
    url: `${SITE_ORIGIN}/felix`
  })

  sectionObserver = new IntersectionObserver(
    entries => entries.forEach(entry => {
      if (entry.isIntersecting) activeSection.value = entry.target.id
    }),
    { rootMargin: '-45% 0px -50% 0px' }
  )
  navigationItems.forEach(item => {
    const el = document.getElementById(item.id)
    if (el) sectionObserver.observe(el)
  })

  photos.value = await loadGallery()
  loading.value = false
  observeReveals()
})

onBeforeUnmount(() => sectionObserver?.disconnect())
</script>

<style scoped>
.felix {
  --c-orange: var(--accent-orange);
  --c-pink: #ff8fb1;
  --c-violet: #b08cff;
  --c-blue: #6aa8ff;
  --c-green: #3ddc97;
  position: relative;
  color: var(--text-light);
  background: var(--bg-darker);
  overflow-x: clip;
}
.rail {
  position: fixed;
  right: 1.1rem;
  top: 50%;
  transform: translateY(-50%);
  z-index: 40;
  display: grid;
  gap: 0.35rem;
}
.rail-item {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 0.6rem;
  padding: 0;
  border: 0;
  background: transparent;
  color: var(--text-muted);
  cursor: pointer;
}
.rail-label {
  padding: 0.3rem 0.7rem;
  border-radius: var(--radius-pill);
  font-size: 0.78rem;
  font-weight: 600;
  background: rgb(18 18 18 / 0.85);
  border: 1px solid var(--border-color-strong);
  backdrop-filter: blur(8px);
  opacity: 0;
  transform: translateX(8px);
  transition: opacity 0.25s, transform 0.25s var(--ease-out);
  pointer-events: none;
  white-space: nowrap;
}
.rail-item:hover .rail-label {
  opacity: 1;
  transform: none;
}
.rail-dot {
  width: 34px;
  height: 34px;
  display: grid;
  place-items: center;
  border-radius: 50%;
  font-size: 0.8rem;
  background: rgb(18 18 18 / 0.7);
  border: 1px solid var(--border-color-strong);
  backdrop-filter: blur(8px);
  transition: all 0.25s var(--ease-out);
}
.rail-item.active .rail-dot {
  color: #101010;
  background: linear-gradient(135deg, var(--c-orange), var(--c-pink));
  border-color: transparent;
  box-shadow: 0 0 22px rgb(255 143 177 / 0.5);
  transform: scale(1.12);
}
.felix .footer {
  margin: 0;
  padding: 2rem 0 2.6rem;
  border-top: 1px solid var(--border-color);
  color: var(--text-muted);
  font-size: 0.88rem;
  text-align: left;
}
.footer-in {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  gap: 0.6rem 2rem;
}
.felix .footer a {
  color: var(--c-orange);
  text-decoration: none;
}
@media (max-width: 1320px) {
  .rail {
    display: none;
  }
}
</style>
