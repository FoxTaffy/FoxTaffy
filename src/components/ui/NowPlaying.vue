<template>
  <a v-if="track" :href="track.url" class="link-card now-playing" target="_blank" rel="noopener noreferrer">
    <img v-if="track.artworkUrl" :src="track.artworkUrl" alt="">
    <span class="link-card-body">
      <span class="link-card-text">Сейчас играет в Spotify</span>
      <span class="link-card-title">{{ track.title }}</span>
      <span class="link-card-text">{{ track.artist }}</span>
    </span>
    <i class="fas fa-arrow-right"></i>
  </a>
</template>

<script setup>
import { onBeforeUnmount, onMounted, ref } from 'vue'

// nginx проксирует этот адрес в публичный API Bloomly
const ENDPOINT = '/api/now-playing'
const REFRESH_MS = 30_000

const track = ref(null)
let timer = null

async function refresh() {
  if (document.hidden) return
  try {
    const response = await fetch(ENDPOINT)
    track.value = response.ok ? (await response.json()).data?.track ?? null : null
  } catch {
    track.value = null
  }
}

onMounted(() => {
  refresh()
  timer = setInterval(refresh, REFRESH_MS)
})

onBeforeUnmount(() => clearInterval(timer))
</script>
