<template>
  <!-- Первый экран /events и /gallery: тот же StoryHero, что у /taffy и /felix -->
  <StoryHero :word="word" :images="strip" :strip-half="24">
    <div class="hero-inner">
      <div class="hero-text">
        <slot name="back" />
        <p class="eyebrow reveal">{{ eyebrow }}</p>
        <h1 class="hero-title reveal" style="--d: 80ms">
          {{ title }}
          <span v-if="accent" class="grad-text">{{ accent }}</span>
        </h1>
        <p v-if="lead" class="hero-lead reveal" style="--d: 160ms">{{ lead }}</p>
        <ul v-if="stats.length" class="hero-stats reveal" style="--d: 240ms">
          <li v-for="stat in stats" :key="stat.label">
            <strong>{{ stat.value }}</strong>
            <span>{{ stat.label }}</span>
          </li>
        </ul>
        <div class="hero-cta reveal" style="--d: 320ms">
          <slot />
        </div>
      </div>
      <div class="hero-media reveal" style="--d: 160ms">
        <slot name="media" />
      </div>
    </div>
  </StoryHero>
</template>

<script setup>
import StoryHero from './StoryHero.vue'

defineProps({
  word: { type: String, required: true },
  eyebrow: { type: String, required: true },
  title: { type: String, required: true },
  accent: { type: String, default: '' },
  lead: { type: String, default: '' },
  // { value, label }
  stats: { type: Array, default: () => [] },
  strip: { type: Array, default: () => [] }
})
</script>
