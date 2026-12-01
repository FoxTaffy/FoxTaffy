<template>
  <section id="facts" class="section">
    <div class="wrap">
      <p class="eyebrow reveal">Интересные моменты нашей истории</p>
      <h2 class="section-title reveal">{{ facts.length }} {{ pluralize(facts.length, ['факт', 'факта', 'фактов']) }} <span class="grad-text">о нас</span></h2>

      <ol class="bento">
        <li
          v-for="(f, i) in facts"
          :key="f.title"
          class="bento-card reveal"
          :class="{ wide: WIDE_FACTS.includes(i), solid: i in SOLID_FACTS }"
          :style="{ '--tone': SOLID_FACTS[i] || TONES[i % TONES.length], '--d': `${(i % 3) * 80}ms` }"
        >
          <span class="bento-num" aria-hidden="true">{{ String(i + 1).padStart(2, '0') }}</span>
          <span class="bento-ico"><font-awesome-icon :icon="iconPair(f.icon)" /></span>
          <h3>{{ f.title }}</h3>
          <p>{{ f.description }}</p>
        </li>
      </ol>
    </div>
  </section>
</template>

<script setup>
import { facts } from '@/data/felix'
import { pluralize } from '@/utils/format'
import { iconPair } from '@/utils/icon'
import { BLUE, ORANGE, PINK, TONES } from './tones'

// Широкие и залитые цветом карточки (номера с нуля)
const WIDE_FACTS = [0, 5, 8]
const SOLID_FACTS = { 0: ORANGE, 5: BLUE, 8: PINK }
</script>

<style scoped>
.bento {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  grid-auto-flow: dense;
  gap: 1rem;
  list-style: none;
  margin: 0;
  padding: 0;
}
.bento-card {
  position: relative;
  overflow: hidden;
  padding: 1.6rem;
  border-radius: 24px;
  border: 1px solid var(--border-color);
  background: radial-gradient(260px 180px at 100% 0%, color-mix(in srgb, var(--tone) 18%, transparent), transparent 70%), #191919;
}
.bento-card.wide {
  grid-column: span 2;
}
.bento-card.solid {
  color: #14110e;
  border: 0;
  background: var(--tone);
}
.bento-num {
  position: absolute;
  right: 1.1rem;
  top: 0.6rem;
  font-size: 3.4rem;
  font-weight: 900;
  letter-spacing: -0.05em;
  color: color-mix(in srgb, var(--tone) 30%, transparent);
}
.solid .bento-num {
  color: rgb(0 0 0 / 0.16);
}
.bento-ico {
  display: grid;
  place-items: center;
  width: 52px;
  height: 52px;
  margin-bottom: 1.2rem;
  border-radius: 16px;
  font-size: 1.4rem;
  color: #101010;
  background: var(--tone);
}
.solid .bento-ico {
  color: var(--tone);
  background: #14110e;
}
.bento-card h3 {
  margin: 0 0 0.5rem;
  font-size: 1.2rem;
  font-weight: 800;
}
.bento-card.wide h3 {
  font-size: 1.7rem;
}
.bento-card p {
  margin: 0;
  line-height: 1.65;
  color: rgb(var(--white-rgb) / 0.75);
}
.bento-card.solid p {
  color: #2a1d14;
  font-weight: 500;
}
@media (max-width: 960px) {
  .bento {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 560px) {
  .bento {
    grid-template-columns: minmax(0, 1fr);
  }
  .bento-card.wide {
    grid-column: auto;
  }
}
</style>
