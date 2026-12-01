<template>
  <section id="story" class="section story">
    <div class="wrap story-grid">
      <div class="story-main">
        <p class="eyebrow reveal">История</p>
        <h2 class="section-title reveal">Фурсона, ставшая <span class="grad-text">частью меня</span></h2>
        <p class="story-text reveal" v-for="(p, i) in character.story" :key="i">{{ p }}</p>
      </div>

      <aside class="story-side">
        <div class="fact-card reveal">
          <div class="fact-head">
            <img :src="avatarImage" alt="" />
            <div>
              <h3>Fox Taffy</h3>
              <p>Паспорт персонажа</p>
            </div>
            <font-awesome-icon :icon="['fas', 'paw']" class="fact-paw" />
          </div>
          <dl class="facts">
            <div v-for="f in character.facts" :key="f.label" class="fact-row">
              <dt>{{ f.label }}</dt>
              <dd>{{ f.value }}</dd>
            </div>
          </dl>
        </div>

      </aside>
    </div>

    <div class="wrap colors reveal">
      <h3 class="colors-title">Палитра <span>нажмите на цвет, чтобы скопировать</span></h3>
      <div class="swatches">
        <button
          v-for="c in palette"
          :key="c.hex"
          class="swatch"
          :style="{ '--c': c.hex }"
          :title="`Скопировать ${c.hex}`"
          @click="copyColor(c.hex)"
        >
          <span class="swatch-name">{{ c.name }}</span>
          <span class="swatch-hex">{{ copied === c.hex ? 'Скопировано' : c.hex }}</span>
        </button>
      </div>
    </div>
  </section>
</template>

<script setup>
import { onBeforeUnmount, ref } from 'vue'
import { character, palette } from '@/data/taffy'
import avatarImage from '@/assets/Image/Avatar.jpg'

const copied = ref('')
let copyTimer
async function copyColor(hex) {
  try {
    await navigator.clipboard.writeText(hex)
    copied.value = hex
    clearTimeout(copyTimer)
    copyTimer = setTimeout(() => (copied.value = ''), 1400)
  } catch {
    /* буфер обмена недоступен */
  }
}
onBeforeUnmount(() => clearTimeout(copyTimer))
</script>

<style scoped>
.story-grid {
  display: grid;
  grid-template-columns: 1.35fr 1fr;
  gap: clamp(2rem, 5vw, 4.5rem);
  align-items: center;
}
.story-text {
  margin: 0 0 1.3rem;
  font-size: 1.2rem;
  line-height: 1.8;
  color: rgb(var(--white-rgb) / 0.82);
}
.fact-card {
  overflow: hidden;
  border-radius: 24px;
  background: #1c1b1a;
  border: 1px solid var(--border-color-strong);
  box-shadow: 0 30px 70px rgb(0 0 0 / 0.45);
}
.fact-card.in {
  transform: rotate(1.5deg);
}
.fact-head {
  display: flex;
  align-items: center;
  gap: 1rem;
  padding: 1.3rem 1.5rem;
  color: #1b0e03;
  background: linear-gradient(105deg, var(--c-orange), #ffc05a);
}
.fact-head img {
  width: 64px;
  height: 64px;
  object-fit: cover;
  border-radius: 18px;
  border: 3px solid #fff;
}
.fact-head h3 {
  margin: 0;
  font-size: 1.5rem;
  font-weight: 800;
  line-height: 1.15;
}
.fact-head p {
  margin: 0;
  font-weight: 700;
  font-size: 0.9rem;
}
.fact-paw {
  margin-left: auto;
  font-size: 2.2rem;
  opacity: 0.35;
}
.facts {
  display: block;
  margin: 0;
  padding: 0.6rem 1.5rem 1rem;
}
.fact-row {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  gap: 1.5rem;
  padding: 0.8rem 0;
  border-top: 1px dashed var(--border-color-strong);
}
.fact-row:first-child {
  border-top: 0;
}
.fact-row dt {
  color: var(--text-muted);
  font-size: 0.9rem;
}
.fact-row dd {
  margin: 0;
  text-align: right;
  font-weight: 700;
}
.colors {
  margin-top: clamp(3rem, 6vw, 5rem);
}
.colors-title::after {
  display: none;
}
.colors-title {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 0.3rem 1rem;
  margin: 0 0 1rem;
  font-size: 1.6rem;
  font-weight: 800;
}
.colors-title span {
  font-size: 0.9rem;
  font-weight: 400;
  color: var(--text-muted);
}
.swatches {
  display: flex;
  height: 190px;
  gap: 0.5rem;
}
.swatch {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  justify-content: flex-end;
  align-items: flex-start;
  padding: 1rem;
  border: 0;
  border-radius: 20px;
  background: var(--c);
  color: #14110e;
  font: inherit;
  text-align: left;
  cursor: pointer;
  transition: flex-grow 0.5s var(--ease-out);
}
.swatch:hover,
.swatch:focus-visible {
  flex-grow: 1.8;
}
.swatch-name {
  font-weight: 800;
  font-size: 1.1rem;
}
.swatch-hex {
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  font-size: 0.8rem;
}
@media (max-width: 960px) {
  .story-grid {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 560px) {
  .swatches {
    flex-direction: column;
    height: auto;
  }
  .swatch {
    flex: none;
    flex-direction: row;
    justify-content: space-between;
    align-items: center;
    min-height: 56px;
    border-radius: 14px;
  }
}
</style>
