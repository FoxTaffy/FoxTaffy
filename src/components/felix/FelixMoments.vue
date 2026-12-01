<template>
  <section id="beginning" class="section">
    <div class="wrap">
      <p class="eyebrow reveal">Discord · CS:GO · 2020</p>
      <h2 class="section-title reveal">Как всё <span class="grad-text">начиналось</span></h2>

      <div class="moments">
        <article
          v-for="(m, i) in moments"
          :key="m.title"
          class="moment reveal"
          :style="{ '--tone': i ? PINK : BLUE, '--d': `${i * 120}ms` }"
        >
          <span class="moment-ico"><font-awesome-icon :icon="iconPair(m.icon)" /></span>
          <span class="moment-step">Шаг {{ i + 1 }}</span>
          <h3>{{ m.title }}</h3>
          <p>{{ m.text }}</p>
        </article>
      </div>

      <blockquote class="big-quote reveal">
        <p>{{ momentQuote }}</p>
      </blockquote>
    </div>
  </section>
</template>

<script setup>
import { moments, momentQuote } from '@/data/felix'
import { iconPair } from '@/utils/icon'
import { BLUE, PINK } from './tones'
</script>

<style scoped>
.moments {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: clamp(1.2rem, 3vw, 2.5rem);
}
.moment {
  position: relative;
  overflow: hidden;
  padding: clamp(1.6rem, 3.5vw, 2.8rem);
  border-radius: 28px;
  border: 1px solid color-mix(in srgb, var(--tone) 38%, transparent);
  background: radial-gradient(420px 260px at 100% 0%, color-mix(in srgb, var(--tone) 26%, transparent), transparent 70%), #191919;
}
.moment-ico {
  display: grid;
  place-items: center;
  width: 64px;
  height: 64px;
  margin-bottom: 1.4rem;
  border-radius: 20px;
  font-size: 1.7rem;
  color: #101010;
  background: var(--tone);
  transform: rotate(-6deg);
}
.moment-step {
  position: absolute;
  right: 1.6rem;
  top: 1.4rem;
  font-weight: 800;
  color: var(--tone);
}
.moment h3 {
  margin: 0 0 0.8rem;
  font-size: clamp(1.5rem, 2.6vw, 2rem);
  font-weight: 800;
  letter-spacing: -0.02em;
}
.moment p {
  margin: 0;
  font-size: 1.1rem;
  line-height: 1.8;
  color: rgb(var(--white-rgb) / 0.82);
}
@media (max-width: 960px) {
  .moments {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>
