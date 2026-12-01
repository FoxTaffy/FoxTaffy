<template>
  <StoryHero word="TAFFY" :images="stripImages" :strip-half="32">
    <div class="hero-inner">
      <div class="hero-portrait reveal">
        <img
          v-for="(a, i) in heroArts"
          :key="a.id"
          :src="a.thumbnail_url || a.image_url"
          :class="['hero-card-art', `hero-card-art-${i + 1}`]"
          alt=""
        />
        <div class="portrait-frame">
          <img :src="avatarImage" alt="Fox Taffy" class="portrait-img" />
        </div>
        <span class="portrait-tag"><font-awesome-icon :icon="['fas', 'paw']" /> лис</span>
      </div>

      <div class="hero-text">
        <p class="eyebrow reveal" style="--d: 80ms">Character story · {{ character.createdYear }}–{{ lastYear }}</p>
        <h1 class="hero-title reveal" style="--d: 160ms">
          Fox <span class="grad-text">Taffy</span>
        </h1>
        <p class="hero-lead reveal" style="--d: 240ms">
          Как один рыжий лис с голубым носом прошёл путь от первых набросков до узнаваемого образа.
        </p>

        <ul class="hero-stats reveal" style="--d: 320ms">
          <li>
            <strong>{{ yearsActive }}</strong>
            <span>{{ pluralize(yearsActive, ['год', 'года', 'лет']) }} истории</span>
          </li>
          <li>
            <strong>{{ drawnCount }}</strong>
            <span>{{ pluralize(drawnCount, ['версия', 'версии', 'версий']) }} дизайна</span>
          </li>
          <li>
            <strong>{{ arts.length }}</strong>
            <span>{{ pluralize(arts.length, ['арт', 'арта', 'артов']) }} в галерее</span>
          </li>
        </ul>

        <div class="hero-cta reveal" style="--d: 400ms">
          <a href="#evolution" class="btn btn-primary" @click.prevent="scrollToId('evolution')">
            Смотреть эволюцию
            <font-awesome-icon :icon="['fas', 'chevron-down']" />
          </a>
          <a href="#gallery" class="btn btn-ghost" @click.prevent="scrollToId('gallery')">Галерея</a>
        </div>
      </div>
    </div>
  </StoryHero>
</template>

<script setup>
import { computed } from 'vue'
import StoryHero from '@/components/story/StoryHero.vue'
import { scrollToId } from '@/composables/useStoryPage'
import { character, steps } from '@/data/taffy'
import { pluralize } from '@/utils/format'
import avatarImage from '@/assets/Image/Avatar.jpg'

const props = defineProps({
  arts: { type: Array, required: true }
})

const lastYear = Number(steps[steps.length - 1].year)
const yearsActive = new Date().getFullYear() - character.createdYear
// фурсьют — воплощение финального дизайна, а не новая его версия
const drawnCount = steps.filter(s => !s.suit).length

// Первые два арта — в коллаже, следующие — в бегущей ленте
const heroArts = computed(() => props.arts.slice(0, 2))
const stripImages = computed(() => props.arts.slice(2, 16).map(a => a.thumbnail_url || a.image_url))
</script>

<style scoped>
.btn-primary {
  color: #101010;
  background: linear-gradient(95deg, var(--c-orange), #ffb457);
  box-shadow: 0 8px 28px rgb(var(--accent-orange-rgb) / 0.35);
}
.btn-primary:hover {
  box-shadow: 0 12px 36px rgb(var(--accent-orange-rgb) / 0.5);
}
.hero-inner {
  flex: 1;
  width: min(1180px, 100% - 3rem);
  display: grid;
  grid-template-columns: 1.1fr 0.9fr;
  align-items: center;
  gap: clamp(2rem, 5vw, 4rem);
  padding-bottom: 2rem;
}
.hero-text {
  order: -1;
}
.hero-portrait {
  position: relative;
  justify-self: center;
  width: clamp(230px, 28vw, 380px);
  aspect-ratio: 1;
}
.portrait-frame {
  position: relative;
  z-index: 2;
  width: 100%;
  height: 100%;
  padding: 6px;
  border-radius: 32% 32% 32% 32% / 30% 30% 30% 30%;
  background: conic-gradient(from 210deg, var(--c-orange), #ffc05a, var(--c-mint), #9fc4e8, var(--c-orange));
  box-shadow: 0 40px 90px rgb(0 0 0 / 0.6), 0 0 90px rgb(var(--accent-orange-rgb) / 0.3);
  animation: story-float 7s ease-in-out infinite;
}
.portrait-img {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
  border-radius: inherit;
}
.hero-card-art {
  position: absolute;
  width: 62%;
  aspect-ratio: 3 / 4;
  object-fit: cover;
  border-radius: var(--radius-lg);
  border: 5px solid #f4efe8;
  box-shadow: 0 24px 60px rgb(0 0 0 / 0.55);
  transition: transform 0.6s var(--ease-out);
}
.hero-card-art-1 {
  left: -22%;
  top: -12%;
  transform: rotate(-11deg);
}
.hero-card-art-2 {
  right: -20%;
  bottom: -14%;
  transform: rotate(10deg);
}
.hero-portrait:hover .hero-card-art-1 {
  transform: rotate(-15deg) translate(-14px, -8px);
}
.hero-portrait:hover .hero-card-art-2 {
  transform: rotate(14deg) translate(14px, 8px);
}
.portrait-tag {
  position: absolute;
  z-index: 3;
  left: -8px;
  bottom: 18px;
  display: inline-flex;
  align-items: center;
  gap: 0.45rem;
  padding: 0.5rem 1.1rem;
  border-radius: var(--radius-pill);
  font-size: 0.95rem;
  font-weight: 800;
  color: #101010;
  background: var(--c-mint);
  transform: rotate(-6deg);
  box-shadow: 0 10px 24px rgb(0 0 0 / 0.4);
}
.hero-title {
  margin: 0;
  font-size: clamp(4rem, min(11vw, 15vh), 9.5rem);
  font-weight: 800;
  line-height: 0.88;
  letter-spacing: -0.045em;
}
.hero-title .grad-text {
  display: block;
  padding-bottom: 0.14em;
  margin-bottom: -0.14em;
}
.hero-lead {
  margin: 1.6rem 0 0;
  max-width: 32rem;
  font-size: clamp(1.05rem, 1.6vw, 1.25rem);
  line-height: 1.6;
  color: rgb(var(--white-rgb) / 0.72);
}
.hero-stats {
  display: flex;
  flex-wrap: wrap;
  list-style: none;
  padding: 0;
  margin: 1.8rem 0 0;
}
.hero-stats li {
  padding: 0 1.8rem;
  border-left: 1px solid var(--border-color-strong);
}
.hero-stats strong {
  display: block;
  font-size: 2.6rem;
  font-weight: 800;
  line-height: 1;
}
.hero-cta {
  display: flex;
  flex-wrap: wrap;
  gap: 0.75rem;
  margin-top: 2rem;
}
@media (max-width: 960px) {
  .hero-inner {
    grid-template-columns: 1fr;
    justify-items: center;
    align-content: center;
    gap: 3.5rem;
    text-align: center;
  }
  .hero-text {
    order: 0;
  }
  .hero-portrait {
    width: min(250px, 58vw);
    margin-top: 1.5rem;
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
  .hero-stats {
    flex-wrap: nowrap;
  }
  .hero-stats li {
    padding: 0 0.8rem;
  }
  .hero-stats span {
    font-size: 0.75rem;
  }
  .hero-stats strong {
    font-size: 2rem;
  }
}
</style>
