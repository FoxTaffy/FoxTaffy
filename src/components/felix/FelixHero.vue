<template>
  <StoryHero word="LOVE" :images="stripImages" :strip-half="24">
    <div class="hero-inner">
      <div class="hero-text">
        <p class="eyebrow reveal">Felix &amp; Taffy · 2020 — навсегда</p>
        <h1 class="hero-title reveal" style="--d: 100ms">
          История нашей <span class="grad-text">любви</span>
        </h1>
        <p class="hero-lead reveal" style="--d: 200ms">
          От случайной катки в CS:GO до путешествий, общего дома и нашего сына Фелли.
        </p>

        <ul class="hero-stats reveal" style="--d: 300ms">
          <li><strong>{{ daysTogether }}</strong><span>{{ pluralize(daysTogether, ['день', 'дня', 'дней']) }} вместе</span></li>
          <li><strong>{{ tripCount }}</strong><span>{{ pluralize(tripCount, ['путешествие', 'путешествия', 'путешествий']) }}</span></li>
          <li><strong>{{ facts.length }}</strong><span>{{ pluralize(facts.length, ['факт', 'факта', 'фактов']) }} о нас</span></li>
        </ul>

        <div class="hero-cta reveal" style="--d: 400ms">
          <a href="#beginning" class="btn btn-primary" @click.prevent="scrollToId('beginning')">
            Читать историю
            <font-awesome-icon :icon="['fas', 'chevron-down']" />
          </a>
          <router-link to="/taffy" class="btn btn-ghost">
            <font-awesome-icon :icon="['fas', 'paw']" />
            История Taffy
          </router-link>
        </div>
      </div>

      <div class="collage reveal" style="--d: 200ms">
        <figure class="polaroid polaroid-a">
          <img :src="heroPhotos[0].image" alt="" />
        </figure>
        <figure class="polaroid polaroid-b">
          <img :src="heroPhotos[1].image" alt="" :style="{ objectPosition: heroPhotos[1].imagePosition }" />
          <figcaption>Гамбург · 2026</figcaption>
        </figure>
        <div class="collage-main">
          <img :src="heroImage" alt="Taffy и Felix у костра" />
        </div>
        <span class="collage-heart" aria-hidden="true"><font-awesome-icon :icon="['fas', 'heart']" /></span>
        <span class="collage-tag">{{ together }}</span>
      </div>
    </div>
  </StoryHero>
</template>

<script setup>
import { computed } from 'vue'
import StoryHero from '@/components/story/StoryHero.vue'
import { scrollToId } from '@/composables/useStoryPage'
import { elapsedYearsMonths, pluralize } from '@/utils/format'
import { journeys, facts, HERO_IMAGE as heroImage, MET_DATE } from '@/data/felix'

const props = defineProps({
  // Миниатюры артов: чередуются в ленте с фото поездок
  arts: { type: Array, required: true }
})

const tripCount = journeys.filter(journey => !journey.future).length
const { years, months } = elapsedYearsMonths(MET_DATE)
const together = [
  `${years} ${pluralize(years, ['год', 'года', 'лет'])}`,
  months && `${months} ${pluralize(months, ['месяц', 'месяца', 'месяцев'])}`
].filter(Boolean).join(' и ')
const daysTogether = Math.floor((Date.now() - MET_DATE) / 86400000)

// Фото для полароидов: сзади первая встреча, спереди мы в Гамбурге
const heroPhotos = ['trip-1', 'trip-8'].map(id => journeys.find(j => j.id === id))

const stripImages = computed(() => {
  const arts = props.arts.slice(0, 12)
  const list = journeys.flatMap((j, i) => (arts[i] ? [j.image, arts[i]] : [j.image]))
  list.push(...arts.slice(journeys.length))
  return list
})
</script>

<style scoped>
.hero-inner {
  flex: 1;
  width: min(1180px, 100% - 3rem);
  display: grid;
  grid-template-columns: 1fr 1fr;
  align-items: center;
  gap: clamp(2rem, 5vw, 4rem);
  padding: 0 0 1.5rem;
}
.hero-title {
  margin: 0;
  font-size: clamp(3rem, min(7vw, 9.6vh), 6.2rem);
  font-weight: 800;
  line-height: 0.98;
  letter-spacing: -0.04em;
}
.hero-title .grad-text {
  display: block;
  font-size: 1.5em;
  padding-bottom: 0.1em;
  margin-bottom: -0.1em;
}
.hero-lead {
  margin: 1.4rem 0 0;
  max-width: 32rem;
  font-size: clamp(1.05rem, 1.6vw, 1.22rem);
  line-height: 1.6;
  color: rgb(var(--white-rgb) / 0.72);
}
.hero-stats {
  display: flex;
  flex-wrap: wrap;
  list-style: none;
  padding: 0;
  margin: 1.7rem 0 0;
}
.hero-stats li {
  padding: 0 1.6rem;
  border-left: 1px solid var(--border-color-strong);
}
.hero-stats strong {
  display: block;
  font-size: 2.5rem;
  font-weight: 800;
  line-height: 1;
  font-variant-numeric: tabular-nums;
}
.hero-cta {
  display: flex;
  flex-wrap: wrap;
  gap: 0.75rem;
  margin-top: 1.8rem;
}
.collage {
  position: relative;
  justify-self: center;
  width: min(420px, 100%, 52vh);
  min-width: 260px;
  aspect-ratio: 1;
}
.collage-main {
  position: relative;
  z-index: 2;
  width: 100%;
  height: 100%;
  padding: 7px;
  border-radius: 30%;
  background: conic-gradient(from 210deg, var(--c-orange), var(--c-pink), var(--c-violet), var(--c-blue), var(--c-orange));
  box-shadow: 0 40px 90px rgb(0 0 0 / 0.6), 0 0 90px rgb(255 143 177 / 0.3);
  animation: story-float 7s ease-in-out infinite;
}
.collage-main img {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
  border-radius: inherit;
}
.polaroid {
  position: absolute;
  width: 56%;
  margin: 0;
  padding: 8px 8px 0;
  border-radius: 8px;
  background: #f6f1ea;
  color: #2a2320;
  box-shadow: 0 24px 60px rgb(0 0 0 / 0.55);
  transition: transform 0.6s var(--ease-out);
}
.polaroid img {
  display: block;
  width: 100%;
  aspect-ratio: 4 / 5;
  object-fit: cover;
  border-radius: 3px;
}
.polaroid figcaption {
  padding: 0.55rem 0;
  font-size: 0.8rem;
  font-weight: 700;
  text-align: center;
}
.polaroid-a {
  padding-bottom: 8px;
  left: -17%;
  top: -11%;
  transform: rotate(-11deg);
}
.polaroid-b {
  right: -17%;
  bottom: -12%;
  z-index: 3;
  width: 46%;
  transform: rotate(9deg);
}
.collage:hover .polaroid-a {
  transform: rotate(-15deg) translate(-16px, -8px);
}
.collage:hover .polaroid-b {
  transform: rotate(13deg) translate(16px, 8px);
}
.collage-heart {
  position: absolute;
  z-index: 4;
  right: -4%;
  top: -4%;
  width: 72px;
  height: 72px;
  display: grid;
  place-items: center;
  border-radius: 50%;
  font-size: 2rem;
  color: #fff;
  background: linear-gradient(135deg, var(--c-pink), #ff5c8a);
  box-shadow: 0 14px 34px rgb(255 92 138 / 0.55);
  animation: story-beat 2.4s ease-in-out infinite;
}
.collage-tag {
  position: absolute;
  z-index: 4;
  left: -4%;
  bottom: 6%;
  padding: 0.6rem 1.2rem;
  border-radius: var(--radius-pill);
  font-size: 0.95rem;
  font-weight: 800;
  color: #101010;
  background: #ffc05a;
  transform: rotate(-6deg);
  box-shadow: 0 10px 24px rgb(0 0 0 / 0.4);
  white-space: nowrap;
}
@media (max-width: 960px) {
  .hero-inner {
    grid-template-columns: minmax(0, 1fr);
  }
  .hero-inner {
    gap: 4rem;
    text-align: center;
  }
  .collage {
    order: -1;
    width: min(300px, 66vw);
    min-width: 0;
    margin-top: 2.5rem;
  }
  .hero-lead {
    margin-inline: auto;
  }
  .hero-stats,
  .hero-cta {
    justify-content: center;
  }
}

@media (max-width: 560px) {
  .hero-inner {
    width: calc(100% - 2rem);
  }
  .hero-stats li {
    padding: 0 0.9rem;
  }
  .hero-stats strong {
    font-size: 1.8rem;
  }
  .hero-cta .btn {
    width: 100%;
    justify-content: center;
  }
}
</style>
