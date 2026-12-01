<template>
  <section id="travels" class="section">
    <div class="wrap">
      <p class="eyebrow reveal">{{ tripCount }} {{ pluralize(tripCount, ['незабываемое путешествие', 'незабываемых путешествия', 'незабываемых путешествий']) }}</p>
      <h2 class="section-title reveal">Наши <span class="grad-text">путешествия</span></h2>
    </div>

    <nav class="trip-rail" aria-label="Путешествия">
      <div class="trip-rail-inner" ref="tripRail">
        <button
          v-for="(j, i) in journeys"
          :key="j.id"
          class="trip-pill"
          :class="{ active: active === i }"
          :title="j.title"
          @click="goTo(i)"
        >
          {{ j.future ? 'Скоро' : j.date.replace('Январь — август', 'Переезд') }}
        </button>
      </div>
    </nav>

    <div class="wrap chapters">
      <article
        v-for="(j, i) in journeys"
        :key="j.id"
        class="chapter"
        :class="{ flip: i % 2 === 1, active: active === i, future: j.future }"
        :style="{ '--tone': TONES[i % TONES.length] }"
        :ref="el => (elements[i] = el)"
      >
        <span class="chapter-node" aria-hidden="true"><font-awesome-icon :icon="['fas', 'heart']" /></span>

        <figure class="chapter-media reveal">
          <button class="media-frame" :aria-label="`Открыть фото: ${j.title}`" @click="$emit('open', slides, i)">
            <span class="media-window">
              <img :src="j.image" class="media-backdrop" alt="" loading="lazy" />
              <img :src="j.image" class="media-photo" :alt="j.title" loading="lazy" />
            </span>
            <span class="media-caption">
              <span>{{ j.date }}</span>
              <font-awesome-icon :icon="['fas', 'search-plus']" />
            </span>
          </button>
          <span class="media-badge">{{ j.year }}</span>
        </figure>

        <div class="chapter-body reveal" style="--d: 120ms">
          <p class="chapter-kicker">
            {{ j.future ? 'Впереди' : `Путешествие ${i + 1}` }} · {{ j.date }}
          </p>
          <h3 class="chapter-title">{{ j.title }}</h3>
          <p class="chapter-text">{{ j.text }}</p>
          <blockquote v-if="j.note" class="note">
            <font-awesome-icon :icon="['fas', 'quote-left']" class="note-ico" />
            <p>{{ j.note }}</p>
          </blockquote>
          <router-link v-if="j.event" :to="j.event.to" class="event-link">
            <font-awesome-icon :icon="['fas', 'paw']" />
            {{ j.event.label }}
            <font-awesome-icon :icon="['fas', 'arrow-right']" />
          </router-link>
        </div>
      </article>
    </div>
  </section>
</template>

<script setup>
import { ref } from 'vue'
import { journeys } from '@/data/felix'
import { motionBehavior, useChapters } from '@/composables/useStoryPage'
import { pluralize } from '@/utils/format'
import { TONES } from './tones'

defineEmits(['open'])

const tripCount = journeys.filter(journey => !journey.future).length
const slides = journeys.map(j => ({ src: j.image, title: j.title, sub: j.date }))

const tripRail = ref(null)
// Активная глава подсвечивается в ленте дат; на узком экране лента прокручивается сама
const { elements, active, goTo } = useChapters(0.55, ({ index, changed }) => {
  const rail = tripRail.value
  const pill = changed && rail?.children[index]
  if (pill) rail.scrollTo({ left: pill.offsetLeft - (rail.clientWidth - pill.offsetWidth) / 2, behavior: motionBehavior() })
})
</script>

<style scoped>
.trip-rail {
  position: sticky;
  top: 4.2rem;
  z-index: 20;
  margin: 0 0 3.5rem;
  padding: 0.6rem 0;
  background: rgb(18 18 18 / 0.72);
  backdrop-filter: blur(14px);
  border-block: 1px solid var(--border-color);
}
.trip-rail-inner {
  position: relative;
  width: min(1180px, 100% - 3rem);
  margin-inline: auto;
  display: flex;
  gap: 0.4rem;
  overflow-x: auto;
  scrollbar-width: none;
}
.trip-rail-inner::-webkit-scrollbar {
  display: none;
}
.trip-pill {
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
}
.trip-pill:hover {
  color: var(--text-light);
}
.trip-pill.active {
  color: #101010;
  background: linear-gradient(95deg, var(--c-orange), var(--c-pink));
}
.chapters::before {
  content: '';
  position: absolute;
  top: 0;
  bottom: 0;
  left: 50%;
  margin-left: -1px;
  border-left: 2px dashed rgb(var(--white-rgb) / 0.16);
}
.chapter-node {
  position: absolute;
  left: 50%;
  top: 50%;
  width: 38px;
  height: 38px;
  margin: -19px 0 0 -19px;
  display: grid;
  place-items: center;
  border-radius: 50%;
  color: var(--tone);
  background: var(--bg-darker);
  border: 2px solid var(--tone);
  transition: background 0.3s, color 0.3s, box-shadow 0.3s;
}
.chapter.active .chapter-node {
  color: #101010;
  background: var(--tone);
  box-shadow: 0 0 0 7px color-mix(in srgb, var(--tone) 22%, transparent), 0 0 30px var(--tone);
}
.chapter-media {
  position: relative;
  margin: 0;
  width: 100%;
  max-width: 520px;
  justify-self: end;
}
.media-frame {
  display: block;
  width: 100%;
  padding: 12px 12px 0;
  border: 0;
  border-radius: 14px;
  background: #f6f1ea;
  color: #2a2320;
  font: inherit;
  cursor: zoom-in;
  box-shadow: 0 30px 70px rgb(0 0 0 / 0.55), 14px 14px 0 -2px color-mix(in srgb, var(--tone) 85%, transparent);
  transform: rotate(-2.5deg);
  transition: transform 0.5s var(--ease-out);
}
.chapter.flip .media-frame {
  transform: rotate(2.5deg);
}
.chapter .media-frame:hover,
.chapter .media-frame:focus-visible {
  transform: rotate(0deg) scale(1.02);
}
.media-window {
  position: relative;
  display: block;
  aspect-ratio: 4 / 3;
  overflow: hidden;
  border-radius: 6px;
}
.media-caption {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 0.85rem 0.4rem;
  font-weight: 800;
}
.media-badge {
  position: absolute;
  z-index: 1;
  top: -1.1rem;
  left: -0.6rem;
  padding: 0.4rem 1.1rem;
  border-radius: var(--radius-pill);
  font-size: 1.1rem;
  font-weight: 900;
  color: #101010;
  background: var(--tone);
  transform: rotate(-6deg);
  box-shadow: 0 10px 24px rgb(0 0 0 / 0.4);
}
.chapter.future .media-photo {
  filter: saturate(0.55) brightness(0.85);
}
.chapter.future .chapter-body {
  padding: 1.6rem;
  border-radius: 24px;
  border: 2px dashed color-mix(in srgb, var(--tone) 60%, transparent);
}
.chapter-body {
  max-width: 520px;
}
.chapter-kicker {
  margin: 0 0 0.5rem;
  font-weight: 800;
  color: var(--tone);
}
.chapter-title {
  margin: 0 0 1.1rem;
  font-size: clamp(1.8rem, 3.4vw, 2.8rem);
  font-weight: 800;
  line-height: 1.1;
  letter-spacing: -0.025em;
}
.chapter-text {
  margin: 0 0 1.4rem;
  font-size: 1.05rem;
  line-height: 1.8;
  color: rgb(var(--white-rgb) / 0.82);
}
.note {
  position: relative;
  margin: 0;
  padding: 1.1rem 1.3rem 1.1rem 3.2rem;
  border-radius: var(--radius-md);
  background: color-mix(in srgb, var(--tone) 12%, transparent);
}
.note p {
  margin: 0;
  line-height: 1.65;
  font-style: italic;
  color: rgb(var(--white-rgb) / 0.86);
}
.note-ico {
  position: absolute;
  left: 1.1rem;
  top: 1.2rem;
  color: var(--tone);
}
.event-link {
  display: inline-flex;
  align-items: center;
  gap: 0.55rem;
  margin-top: 1.2rem;
  padding: 0.6rem 1.2rem;
  border-radius: var(--radius-pill);
  border: 2px solid var(--tone);
  color: var(--text-light);
  font-weight: 700;
  text-decoration: none;
  transition: background 0.2s, color 0.2s;
}
.event-link:hover {
  color: #101010;
  background: var(--tone);
}
@media (max-width: 960px) {
  .chapters::before,
  .chapter-node {
    display: none;
  }
  .chapter {
    grid-template-columns: minmax(0, 1fr);
    gap: 2rem;
  }
  .chapter .chapter-media,
  .chapter-body {
    justify-self: center;
  }
}

@media (max-width: 560px) {
  .trip-rail-inner {
    width: calc(100% - 2rem);
  }
}
</style>
