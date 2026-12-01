<template>
  <header class="hero" ref="heroRef" @pointermove="onHeroMove">
    <div class="hero-glow hero-glow-a" :style="glowStyle(1)"></div>
    <div class="hero-glow hero-glow-b" :style="glowStyle(-1.6)"></div>
    <div class="hero-grid" aria-hidden="true"></div>
    <div class="hero-word" aria-hidden="true">{{ word }}</div>

    <slot />

    <div v-if="images.length" class="strip" aria-hidden="true">
      <div class="strip-track">
        <!-- две одинаковые половины: сдвиг на -50% совпадает с началом, шва не видно -->
        <img v-for="(src, i) in loop" :key="i" :src="src" alt="" />
      </div>
    </div>
  </header>
</template>

<script setup>
import { computed, reactive, ref } from 'vue'
import { prefersReducedMotion } from '@/composables/useStoryPage'

const props = defineProps({
  // Крупное слово на фоне
  word: { type: String, required: true },
  // Картинки бегущей ленты
  images: { type: Array, required: true },
  // Половина ленты должна быть шире любого экрана, иначе справа появляется пустота
  stripHalf: { type: Number, required: true }
})

const loop = computed(() => {
  const list = props.images
  if (!list.length) return []
  const half = Array.from({ length: Math.ceil(props.stripHalf / list.length) }, () => list).flat()
  return [...half, ...half]
})

// Параллакс свечения за курсором
const heroRef = ref(null)
const mouse = reactive({ x: 0, y: 0 })

function onHeroMove(e) {
  if (prefersReducedMotion() || !heroRef.value) return
  const r = heroRef.value.getBoundingClientRect()
  mouse.x = (e.clientX - r.left) / r.width - 0.5
  mouse.y = (e.clientY - r.top) / r.height - 0.5
}
const glowStyle = k => ({ transform: `translate(${mouse.x * 80 * k}px, ${mouse.y * 80 * k}px)` })
</script>
