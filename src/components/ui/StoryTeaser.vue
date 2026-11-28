<template>
  <router-link :to="to" class="story-teaser" :class="`is-${tone}`">
    <span class="story-teaser-stack" aria-hidden="true">
      <span v-for="(shot, index) in shots" :key="index" class="story-teaser-shot">
        <img v-if="shot.image" :src="shot.image" alt="" loading="lazy">
        <span v-else class="story-teaser-unknown">?</span>
        <span v-if="shot.label" class="story-teaser-label">{{ shot.label }}</span>
      </span>
    </span>
    <span class="story-teaser-body">
      <span class="story-teaser-title">{{ title }}</span>
      <span class="story-teaser-text">{{ text }}</span>
      <span class="story-teaser-action">{{ action }} <span aria-hidden="true">→</span></span>
    </span>
  </router-link>
</template>

<script setup>
defineProps({
  to: { type: String, required: true },
  title: { type: String, required: true },
  text: { type: String, required: true },
  action: { type: String, required: true },
  // Три «снимка»: { image?, label? }; последний лежит сверху
  shots: { type: Array, required: true },
  tone: { type: String, default: 'story' }
})
</script>
