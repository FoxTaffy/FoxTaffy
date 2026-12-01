<template>
  <section id="evolution" class="section evolution">
    <div class="wrap">
      <p class="eyebrow reveal">Таймлайн</p>
      <h2 class="section-title reveal">Эволюция <span class="grad-text">дизайна</span></h2>
    </div>

    <nav class="year-rail" aria-label="Годы">
      <div class="year-rail-inner">
        <button
          v-for="(s, i) in steps"
          :key="s.year"
          class="year-pill"
          :class="{ active: active === i }"
          @click="goTo(i)"
        >
          {{ s.year }}
        </button>
        <span class="year-progress" :style="{ transform: `scaleX(${progress})` }"></span>
      </div>
    </nav>

    <div class="wrap chapters">
      <article
        v-for="(s, i) in steps"
        :key="s.year"
        :id="`step-${i}`"
        class="chapter"
        :class="{ flip: i % 2 === 1, active: active === i }"
        :style="{ '--tone': TONES[i % TONES.length] }"
        :ref="el => (elements[i] = el)"
      >
        <span class="chapter-node" aria-hidden="true"></span>

        <figure class="chapter-media reveal">
          <button
            v-if="s.artwork && !broken[i]"
            class="media-frame"
            :aria-label="`Открыть: ${s.version}`"
            @click="$emit('open', slides, slideIndex[i])"
          >
            <img :src="s.artwork" class="media-backdrop" alt="" loading="lazy" />
            <img :src="s.artwork" class="media-art" :alt="`Fox Taffy — ${s.version}`" loading="lazy" @error="broken[i] = true" />
            <span class="media-zoom"><font-awesome-icon :icon="['fas', 'search-plus']" /></span>
          </button>
          <div v-else class="media-frame media-empty">
            <strong class="empty-year" aria-hidden="true">{{ s.year }}</strong>
            <font-awesome-icon :icon="['fas', 'paint-brush']" class="empty-ico" />
            <span>Референс скоро появится</span>
          </div>
          <figcaption class="media-badge">{{ badge(s, i) }}</figcaption>
        </figure>

        <div class="chapter-body reveal" style="--d: 120ms">
          <p class="chapter-kicker">{{ s.year }} · Глава {{ i + 1 }}</p>
          <h3 class="chapter-title">{{ s.version }}</h3>

          <ul class="changes">
            <li v-for="(c, ci) in s.changes" :key="ci">{{ c }}</li>
          </ul>

          <blockquote v-if="s.notes" class="chapter-note">
            <font-awesome-icon :icon="['fas', 'quote-left']" class="note-ico" />
            <p>{{ s.notes }}</p>
          </blockquote>
        </div>
      </article>
    </div>
  </section>
</template>

<script setup>
import { computed, reactive, ref } from 'vue'
import { useChapters } from '@/composables/useStoryPage'
import { steps } from '@/data/taffy'

defineEmits(['open'])

// Цвет главы — из палитры персонажа
const TONES = ['#9be04a', '#3ddc97', '#9fc4e8', '#ffb457', '#f2a03d', '#ff7b25', '#3ddc97']
const badge = (s, i) => (s.suit ? 'Фурсьют' : `v${i + 1}.0${s.final ? ' · финал' : ''}`)

// Рисунки, которые не загрузились: вместо них заглушка, и в просмотр они не попадают
const broken = reactive({})
const shown = computed(() => steps.map((s, i) => ({ s, i })).filter(({ s, i }) => s.artwork && !broken[i]))
const slides = computed(() => shown.value.map(({ s }) => ({ src: s.artwork, title: s.version, sub: s.year })))
const slideIndex = computed(() => Object.fromEntries(shown.value.map(({ i }, n) => [i, n])))

const progress = ref(0)
const { elements, active, goTo } = useChapters(0.45, ({ middle }) => {
  const first = elements[0]
  const last = elements[elements.length - 1]
  if (!first || !last) return
  const top = first.getBoundingClientRect().top + window.scrollY
  const bottom = last.getBoundingClientRect().bottom + window.scrollY
  progress.value = Math.min(1, Math.max(0, (window.scrollY + middle - top) / (bottom - top)))
})
</script>

<style scoped>
.year-rail {
  position: sticky;
  top: 4.2rem;
  z-index: 20;
  margin: 1rem 0 3rem;
  padding: 0.6rem 0;
  background: rgb(18 18 18 / 0.72);
  backdrop-filter: blur(14px);
  border-block: 1px solid var(--border-color);
}
.year-rail-inner {
  position: relative;
  width: min(1180px, 100% - 3rem);
  margin-inline: auto;
  display: flex;
  gap: 0.4rem;
  overflow-x: auto;
  scrollbar-width: none;
  padding-bottom: 6px;
}
.year-rail-inner::-webkit-scrollbar {
  display: none;
}
.year-pill {
  flex: 0 0 auto;
  padding: 0.45rem 1rem;
  border-radius: var(--radius-pill);
  border: 1px solid transparent;
  background: transparent;
  color: var(--text-muted);
  font: inherit;
  font-weight: 600;
  font-size: 0.9rem;
  cursor: pointer;
  transition: color 0.25s, background 0.25s, border-color 0.25s;
}
.year-pill:hover {
  color: var(--text-light);
}
.year-pill.active {
  color: #101010;
  background: linear-gradient(95deg, var(--c-orange), #ffb457);
}
.year-progress {
  position: absolute;
  left: 0;
  right: 0;
  bottom: 0;
  height: 2px;
  background: var(--gradient-brand);
  transform-origin: left;
  transition: transform 0.15s linear;
}
.chapters::before {
  content: '';
  position: absolute;
  top: 0;
  bottom: 0;
  left: 50%;
  width: 2px;
  background: linear-gradient(transparent, rgb(var(--white-rgb) / 0.14) 6%, rgb(var(--white-rgb) / 0.14) 94%, transparent);
}
.chapter-node {
  position: absolute;
  left: 50%;
  top: 50%;
  width: 18px;
  height: 18px;
  margin: -9px 0 0 -9px;
  border-radius: 50%;
  background: var(--bg-darker);
  border: 3px solid var(--tone);
  transition: background 0.3s, box-shadow 0.3s;
}
.chapter.active .chapter-node {
  background: var(--tone);
  box-shadow: 0 0 0 7px color-mix(in srgb, var(--tone) 22%, transparent), 0 0 30px var(--tone);
}
.chapter-media {
  position: relative;
  isolation: isolate;
  margin: 0;
  width: 100%;
  max-width: 500px;
  justify-self: end;
}
.chapter-media::before {
  content: '';
  position: absolute;
  inset: 0;
  z-index: -1;
  border-radius: 28px;
  background: var(--tone);
  transform: rotate(-3.5deg);
  transition: transform 0.5s var(--ease-out);
}
.chapter.flip .chapter-media::before {
  transform: rotate(3.5deg);
}
.chapter-media:hover::before {
  transform: rotate(0deg) scale(1.03);
}
.media-frame {
  position: relative;
  display: block;
  width: 100%;
  aspect-ratio: 1;
  padding: 0;
  border: 0;
  border-radius: 28px;
  overflow: hidden;
  isolation: isolate;
  background: var(--card-bg);
  box-shadow: 0 30px 70px rgb(0 0 0 / 0.5);
  cursor: zoom-in;
}
.media-frame img {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
}
.media-backdrop {
  object-fit: cover;
  filter: blur(28px) brightness(0.55) saturate(1.3);
  transform: scale(1.2);
}
.media-art {
  object-fit: contain;
  padding: 1rem;
  filter: drop-shadow(0 14px 24px rgb(0 0 0 / 0.5));
  transition: transform 0.7s var(--ease-out);
}
.media-frame:hover .media-art {
  transform: scale(1.04);
}
.media-zoom {
  position: absolute;
  right: 1rem;
  bottom: 1rem;
  width: 44px;
  height: 44px;
  display: grid;
  place-items: center;
  border-radius: 50%;
  color: #101010;
  background: var(--tone);
  opacity: 0;
  transform: scale(0.8);
  transition: opacity 0.3s, transform 0.3s var(--ease-out);
}
.media-frame:hover .media-zoom,
.media-frame:focus-visible .media-zoom {
  opacity: 1;
  transform: none;
}
.media-empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 0.8rem;
  cursor: default;
  color: rgb(var(--white-rgb) / 0.7);
  background: radial-gradient(circle at 50% 35%, color-mix(in srgb, var(--tone) 30%, transparent), transparent 68%), #191919;
}
.empty-year {
  font-size: clamp(4.5rem, 10vw, 8rem);
  font-weight: 900;
  line-height: 1;
  letter-spacing: -0.05em;
  color: var(--tone);
}
.empty-ico {
  font-size: 1.6rem;
  color: var(--tone);
}
.media-badge {
  position: absolute;
  z-index: 1;
  top: -0.8rem;
  left: 1.2rem;
  padding: 0.35rem 0.9rem;
  border-radius: var(--radius-pill);
  font-size: 0.85rem;
  font-weight: 800;
  color: var(--tone);
  background: #121212;
  border: 2px solid var(--tone);
}
.chapter-body {
  max-width: 500px;
}
.chapter-kicker {
  margin: 0 0 0.5rem;
  font-size: 1rem;
  color: var(--tone);
  font-weight: 800;
}
.chapter-title {
  margin: 0 0 1.4rem;
  font-size: clamp(1.8rem, 3.4vw, 2.8rem);
  font-weight: 800;
  line-height: 1.1;
  letter-spacing: -0.025em;
}
.changes {
  list-style: none;
  padding: 0;
  margin: 0 0 1.6rem;
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
}
.changes li {
  padding: 0.5rem 0.95rem;
  border-radius: var(--radius-pill);
  font-size: 0.93rem;
  line-height: 1.35;
  background: color-mix(in srgb, var(--tone) 13%, transparent);
  border: 1px solid color-mix(in srgb, var(--tone) 35%, transparent);
}
.chapter-note {
  position: relative;
  margin: 0;
  padding: 0 0 0 2.6rem;
}
.chapter-note p {
  margin: 0;
  line-height: 1.75;
  color: rgb(var(--white-rgb) / 0.72);
}
.note-ico {
  position: absolute;
  left: 0;
  top: 0.3rem;
  font-size: 1.5rem;
  color: var(--tone);
}
@media (max-width: 960px) {
  .chapter {
    grid-template-columns: 1fr;
  }
  .chapters::before,
  .chapter-node {
    display: none;
  }
  .chapter-media,
  .chapter.flip .chapter-media,
  .chapter-body {
    justify-self: center;
  }
}

@media (max-width: 560px) {
  .year-pill {
    min-height: 44px;
    display: inline-flex;
    align-items: center;
  }
}
</style>
