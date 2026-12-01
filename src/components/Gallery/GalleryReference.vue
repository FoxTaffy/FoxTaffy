<template>
  <section id="reference" class="section">
    <div class="wrap">
      <div class="section-head">
        <div>
          <p class="eyebrow reveal">Для художников</p>
          <h2 class="section-title reveal">Референс <span class="grad-text">Fox Taffy</span></h2>
        </div>
        <button type="button" class="chip" :class="{ active: showNsfw }" :aria-pressed="showNsfw" @click="toggle">
          {{ showNsfw ? 'NSFW-лист' : 'SFW-лист' }}
        </button>
      </div>

      <div class="sheet panel reveal">
        <img :src="showNsfw ? ReferenceNSFW : ReferenceSFW" alt="Референс-лист Fox Taffy" loading="lazy">
      </div>

      <h3 class="colors-title">Палитра <span>нажмите на цвет, чтобы скопировать код</span></h3>
      <div class="swatches">
        <button
          v-for="color in colors"
          :key="color.hex"
          type="button"
          class="swatch"
          :style="{ background: '#' + color.hex }"
          :title="`Скопировать ${color.hex}`"
          @click="copy(color.hex)"
        >
          <b>{{ color.name }}</b>
          <span>{{ copied === color.hex ? 'Скопировано' : color.hex }}</span>
        </button>
      </div>

      <p class="artist">
        Художник: <b>KODY MOORE</b>
        <a href="https://vk.com/vladimirrbeast" target="_blank" rel="noopener noreferrer">VK</a>
        <a href="https://www.furaffinity.net/user/kodymoore" target="_blank" rel="noopener noreferrer">FurAffinity</a>
      </p>
    </div>
  </section>
</template>

<script setup>
import { onBeforeUnmount, ref } from 'vue'
import { useNsfwToggle } from '@/composables/useNsfwToggle'
import { REFERENCE_COLORS } from '@/config/referenceColors'
import ReferenceSFW from '@/assets/Ref/Reference.webp'
import ReferenceNSFW from '@/assets/Ref/Reference_NSFW.webp'

// Переключатель общий с сеткой артов
const { showNsfw, toggle } = useNsfwToggle()

// Здесь коды показываются и копируются без «#»
const colors = REFERENCE_COLORS.map(({ name, hex }) => ({ name, hex: hex.slice(1) }))

const copied = ref('')
let timer
async function copy(hex) {
  try {
    await navigator.clipboard.writeText(hex)
  } catch {
    return // буфер обмена недоступен
  }
  copied.value = hex
  clearTimeout(timer)
  timer = setTimeout(() => { copied.value = '' }, 1400)
}
onBeforeUnmount(() => clearTimeout(timer))
</script>

<style scoped>
.sheet { max-width: 900px; margin: 0 auto; padding: 0.6rem; }
.sheet img { display: block; width: 100%; border-radius: 18px; }

.colors-title { display: flex; flex-wrap: wrap; align-items: baseline; gap: 0.3rem 1rem; margin: 2.5rem 0 1rem; font-size: 1.5rem; }
.colors-title span { color: var(--text-muted); font-size: 0.9rem; font-weight: 400; }

/* компактные плитки вместо высоких столбиков, как на /taffy */
.swatches { display: grid; grid-template-columns: repeat(auto-fit, minmax(8.5rem, 1fr)); gap: 0.5rem; }
.swatch { display: flex; flex-direction: column; justify-content: flex-end; align-items: flex-start; min-height: 6.5rem; padding: 0.75rem; border: 1px solid var(--border-color-strong); border-radius: 18px; color: #14110e; font: inherit; text-align: left; cursor: pointer; transition: transform 0.3s var(--ease-out); }
.swatch:hover, .swatch:focus-visible { transform: translateY(-5px); }
/* подпись на своей плашке: читается и на тёмном, и на светлом цвете */
.swatch b, .swatch span { padding: 0 0.4rem; background: rgb(255 255 255 / 0.82); }
.swatch b { border-radius: 8px 8px 0 0; font-size: 0.85rem; line-height: 1.5; }
.swatch span { border-radius: 0 8px 8px 8px; font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 0.75rem; }

.artist { display: flex; flex-wrap: wrap; gap: 0.5rem 1rem; margin: 1.5rem 0 0; color: var(--text-muted); }
.artist b { color: var(--text-light); }
.artist a { color: var(--accent-orange); }
</style>
