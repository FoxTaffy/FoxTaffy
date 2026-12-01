<template>
  <div ref="root" class="story-page taffy" :class="{ 'is-ready': ready }">
    <TaffyHero :arts="arts" />
    <TaffyStory />
    <TaffyEvolution @open="openLightbox" />
    <TaffyGallery :arts="arts" :loading="loading" @open="openLightbox" />
    <StoryLightbox ref="lightbox" />
  </div>
</template>

<script setup>
// История персонажа: разделы лежат в components/taffy/
import './story/story.css'
import './taffy/taffy.css'
import { onMounted, ref } from 'vue'
import { furryApi } from '@/api'
import StoryLightbox from '@/components/ui/StoryLightbox.vue'
import TaffyEvolution from './taffy/TaffyEvolution.vue'
import TaffyGallery from './taffy/TaffyGallery.vue'
import TaffyHero from './taffy/TaffyHero.vue'
import TaffyStory from './taffy/TaffyStory.vue'
import { useReveal } from '@/composables/useStoryPage'
import { FALLBACK_ARTS } from '@/data/taffy'
import { soloArts } from '@/utils/soloArts'

const root = ref(null)
const { ready, observeReveals } = useReveal(root)

const lightbox = ref(null)
const openLightbox = (list, index) => lightbox.value.open(list, index)

// Арты из базы; если их нет или запрос не прошёл — запасная подборка из бакета
const arts = ref([])
const loading = ref(true)

onMounted(async () => {
  try {
    const all = await furryApi.getFurryArts({ showNsfw: false, limit: 500, sort: 'newest' })
    const found = soloArts(all)
    arts.value = found.length ? found : FALLBACK_ARTS
  } catch (e) {
    console.error('Не удалось загрузить арты Taffy:', e)
    arts.value = FALLBACK_ARTS
  } finally {
    loading.value = false
    observeReveals()
  }
})
</script>
