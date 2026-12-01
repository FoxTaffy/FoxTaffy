<template>
  <section id="letter" class="section letter-section">
    <div class="wrap letter-wrap">
      <p class="eyebrow reveal">Письмо от сердца к сердцу</p>
      <h2 class="section-title reveal">Моя <span class="grad-text">половинка</span></h2>

      <div class="letter-stage reveal">
        <article class="letter">
          <span class="letter-seal" aria-hidden="true"><font-awesome-icon :icon="['fas', 'heart']" /></span>
          <h3 class="letter-to">Для Felix</h3>
          <p v-for="(p, i) in paragraphs" :key="i" class="letter-p">{{ p }}</p>
          <div class="letter-sign">
            <span>С любовью,</span>
            <strong>Fox Taffy</strong>
          </div>
        </article>
      </div>
    </div>
  </section>
</template>

<script setup>
import { letter as paragraphs } from '@/data/felix'
</script>

<style scoped>
.letter-wrap {
  max-width: 820px;
  text-align: center;
}
.letter-stage {
  position: relative;
  isolation: isolate;
  margin-top: 1rem;
  text-align: left;
}
.letter-stage::before {
  content: '';
  position: absolute;
  inset: 0;
  z-index: -1;
  border-radius: 20px;
  background: linear-gradient(135deg, var(--c-orange), var(--c-pink), var(--c-violet), var(--c-blue));
  transform: rotate(-3deg);
}
.letter {
  position: relative;
  padding: clamp(2rem, 5vw, 3.8rem);
  border-radius: 20px;
  color: #2a2320;
  background: repeating-linear-gradient(transparent 0 2.2rem, rgb(120 90 70 / 0.07) 2.2rem calc(2.2rem + 1px)), #f8f2e9;
  box-shadow: 0 30px 80px rgb(0 0 0 / 0.5);
  transform: rotate(0.8deg);
}
.letter-seal {
  position: absolute;
  right: -1.2rem;
  top: -1.6rem;
  width: 84px;
  height: 84px;
  display: grid;
  place-items: center;
  border-radius: 50%;
  font-size: 2.2rem;
  color: #fff;
  background: radial-gradient(circle at 35% 30%, #ff7da0, #c92f58);
  box-shadow: 0 14px 30px rgb(0 0 0 / 0.4);
  animation: story-beat 2.4s ease-in-out infinite;
}
.letter-to {
  margin: 0 0 1.4rem;
  font-size: clamp(1.9rem, 4vw, 2.8rem);
  font-weight: 800;
  letter-spacing: -0.02em;
  color: #2a2320;
}
.letter-p {
  margin: 0 0 1.2rem;
  font-size: 1.18rem;
  line-height: 1.85;
}
.letter-sign {
  display: grid;
  gap: 0.2rem;
  margin-top: 2rem;
  text-align: right;
}
.letter-sign span {
  color: #7a6a60;
}
.letter-sign strong {
  font-family: Georgia, serif;
  font-size: 2rem;
  font-style: italic;
  color: #c2540a;
}
@media (max-width: 560px) {
  .letter-seal {
    right: -0.4rem;
    width: 64px;
    height: 64px;
    font-size: 1.7rem;
  }
}
</style>
