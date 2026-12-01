<template>
  <section id="felli" class="section felli">
    <div class="wrap">
      <p class="eyebrow reveal">Лис-енотовидный · воплощение нашей любви</p>
      <h2 class="section-title reveal">Наш сын <span class="grad-text">Фелли</span></h2>

      <div class="felli-grid">
        <figure class="felli-portrait reveal">
          <button class="felli-frame" :aria-label="`Открыть: ${currentFelly.title}`" @click="$emit('open', slides, current)">
            <img :src="currentFelly.src" class="media-backdrop" alt="" />
            <Transition name="swap" mode="out-in">
              <img :key="currentFelly.src" :src="currentFelly.src" class="media-photo" :alt="currentFelly.title" />
            </Transition>
          </button>
          <div class="variants">
            <button
              v-for="(a, i) in felly.artworks"
              :key="a.id"
              class="variant"
              :class="{ active: current === i }"
              :aria-label="a.title"
              :title="a.title"
              @click="current = i"
            >
              <img :src="a.src" :alt="a.title" loading="lazy" />
            </button>
          </div>
          <figcaption>
            <strong>{{ currentFelly.title }}</strong>
            <span>{{ currentFelly.caption }}</span>
          </figcaption>
        </figure>

        <div class="felli-side">
          <div class="name-formula reveal">
            <span class="formula-part taffy">Taffy</span>
            <span class="formula-op">+</span>
            <span class="formula-part felix">Felix</span>
            <span class="formula-op">=</span>
            <span class="formula-part result">Felly</span>
          </div>
          <p class="formula-text reveal">{{ felly.description }}</p>

          <div class="heritage">
            <div
              v-for="(h, i) in felly.heritage"
              :key="h.title"
              class="heritage-card reveal"
              :style="{ '--tone': HERITAGE_TONES[i], '--d': `${i * 100}ms` }"
            >
              <h3><span>{{ h.emoji }}</span>{{ h.title }}</h3>
              <ul>
                <li v-for="ab in h.abilities" :key="ab.name">
                  <font-awesome-icon :icon="iconPair(ab.icon)" />
                  {{ ab.name }}
                </li>
              </ul>
            </div>
          </div>
        </div>
      </div>

      <blockquote class="big-quote reveal">
        <p>{{ felly.quote }}</p>
        <cite>— Fox Taffy &amp; Felix</cite>
      </blockquote>
    </div>
  </section>
</template>

<script setup>
import { computed, ref } from 'vue'
import { felly } from '@/data/felix'
import { iconPair } from '@/utils/icon'
import { BLUE, GREEN, ORANGE } from './tones'

defineEmits(['open'])

const HERITAGE_TONES = [BLUE, ORANGE, GREEN]
const current = ref(0)
const currentFelly = computed(() => felly.artworks[current.value])
const slides = felly.artworks.map(a => ({ src: a.src, title: a.title, sub: a.caption }))
</script>

<style scoped>
.section.felli,
.section.felli:hover {
  background-image: radial-gradient(900px 600px at 0% 20%, rgb(61 220 151 / 0.16), transparent 65%), radial-gradient(800px 600px at 100% 80%, rgb(106 168 255 / 0.13), transparent 65%);
}
.felli-grid {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
  gap: clamp(1.6rem, 4vw, 4rem);
  align-items: start;
}
.felli-portrait {
  margin: 0;
}
.felli-frame {
  position: relative;
  display: block;
  width: 100%;
  aspect-ratio: 1;
  padding: 0;
  overflow: hidden;
  isolation: isolate;
  border: 6px solid var(--c-green);
  border-radius: 32px;
  background: var(--card-bg);
  box-shadow: 0 30px 70px rgb(0 0 0 / 0.5), 0 0 80px rgb(61 220 151 / 0.25);
  cursor: zoom-in;
}
.variants {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 0.7rem;
  margin-top: 0.9rem;
}
.variant {
  aspect-ratio: 1;
  padding: 0;
  overflow: hidden;
  border: 3px solid transparent;
  border-radius: 18px;
  background: var(--card-bg);
  cursor: pointer;
  opacity: 0.6;
  transition: opacity 0.25s, border-color 0.25s, transform 0.25s var(--ease-out);
}
.variant img {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
}
.variant:hover {
  opacity: 1;
  transform: translateY(-3px);
}
.variant.active {
  opacity: 1;
  border-color: var(--c-green);
}
.felli-portrait figcaption {
  display: grid;
  gap: 0.25rem;
  margin-top: 1.1rem;
}
.felli-portrait figcaption strong {
  font-size: 1.35rem;
}
.felli-portrait figcaption span {
  color: rgb(var(--white-rgb) / 0.75);
}
.name-formula {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.6rem;
  font-size: clamp(1.3rem, 2.4vw, 2rem);
  font-weight: 800;
}
.formula-part {
  padding: 0.3em 0.7em;
  border-radius: var(--radius-pill);
  color: #101010;
}
.formula-part.taffy {
  background: var(--c-orange);
}
.formula-part.felix {
  background: var(--c-blue);
}
.formula-part.result {
  background: var(--c-green);
  box-shadow: 0 10px 34px rgb(61 220 151 / 0.45);
  transform: rotate(-4deg);
}
.formula-op {
  color: var(--text-muted);
}
.formula-text {
  margin: 1.4rem 0 1.8rem;
  font-size: 1.15rem;
  line-height: 1.75;
  color: rgb(var(--white-rgb) / 0.82);
}
.heritage {
  display: grid;
  gap: 0.9rem;
}
.heritage-card {
  padding: 1.2rem 1.4rem;
  border-radius: 22px;
  border: 1px solid color-mix(in srgb, var(--tone) 40%, transparent);
  background: color-mix(in srgb, var(--tone) 11%, #181818);
}
.heritage-card h3 {
  display: flex;
  align-items: center;
  gap: 0.6rem;
  margin: 0 0 0.8rem;
  font-size: 1.15rem;
  font-weight: 800;
  color: var(--tone);
}
.heritage-card h3 span {
  font-size: 1.5rem;
}
.heritage-card ul {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
  list-style: none;
  margin: 0;
  padding: 0;
}
.heritage-card li {
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
  padding: 0.4rem 0.85rem;
  border-radius: var(--radius-pill);
  font-size: 0.9rem;
  background: rgb(var(--white-rgb) / 0.07);
}
.heritage-card li svg {
  color: var(--tone);
}
.swap-enter-active,
.swap-leave-active {
  transition: opacity 0.25s;
}
.swap-enter-from,
.swap-leave-to {
  opacity: 0;
}
@media (max-width: 960px) {
  .felli-grid {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>
