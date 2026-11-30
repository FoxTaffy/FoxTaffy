<template>
  <div class="taffy" :class="{ 'is-ready': ready }">
    <!-- ===================== HERO ===================== -->
    <header class="hero" ref="heroRef" @pointermove="onHeroMove">
      <div class="hero-glow hero-glow-a" :style="glowStyle(1)"></div>
      <div class="hero-glow hero-glow-b" :style="glowStyle(-1.6)"></div>
      <div class="hero-grid" aria-hidden="true"></div>
      <div class="hero-word" aria-hidden="true">TAFFY</div>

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
            <a href="#evolution" class="btn btn-primary" @click.prevent="scrollTo('evolution')">
              Смотреть эволюцию
              <font-awesome-icon :icon="['fas', 'chevron-down']" />
            </a>
            <a href="#gallery" class="btn btn-ghost" @click.prevent="scrollTo('gallery')">Галерея</a>
          </div>
        </div>
      </div>

      <div v-if="stripArts.length" class="strip" aria-hidden="true">
        <div class="strip-track">
          <!-- две одинаковые половины: сдвиг на -50% совпадает с началом, шва не видно -->
          <img v-for="(a, i) in stripLoop" :key="i" :src="a.thumbnail_url || a.image_url" alt="" />
        </div>
      </div>
    </header>

    <!-- ===================== STORY ===================== -->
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

    <!-- ===================== EVOLUTION ===================== -->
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
            :class="{ active: activeStep === i }"
            @click="goToStep(i)"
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
          :class="{ flip: i % 2 === 1, active: activeStep === i }"
          :style="{ '--tone': TONES[i % TONES.length] }"
          :ref="el => (chapterEls[i] = el)"
        >
          <span class="chapter-node" aria-hidden="true"></span>

          <figure class="chapter-media reveal">
            <button
              v-if="s.artwork && !broken[i]"
              class="media-frame"
              :aria-label="`Открыть: ${s.version}`"
              @click="openLightbox(stepSlides, stepSlideIndex[i])"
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

    <!-- ===================== GALLERY ===================== -->
    <section id="gallery" ref="galleryRef" class="section gallery">
      <div class="wrap">
        <div class="gallery-head">
          <div>
            <p class="eyebrow reveal">Арты</p>
            <h2 class="section-title reveal">Taffy <span class="grad-text">глазами художников</span></h2>
          </div>
          <router-link to="/gallery" class="btn btn-ghost reveal">
            Вся галерея
            <font-awesome-icon :icon="['fas', 'arrow-right']" />
          </router-link>
        </div>

        <div v-if="loading || arts.length" class="masonry" :aria-busy="loading || placed.length < arts.length">
          <div v-for="(col, c) in columns" :key="c" class="masonry-col">
            <template v-for="t in col" :key="t.key">
              <button
                v-if="t.art"
                class="tile arrive"
                :style="{ aspectRatio: t.ratio }"
                @click="openLightbox(artSlides, t.index)"
              >
                <img :src="t.art.thumbnail_url || t.art.image_url" :alt="t.art.title" />
                <span class="tile-info">
                  <strong>{{ t.art.title }}</strong>
                  <em v-if="t.art.artist_name">{{ t.art.artist_name }}</em>
                </span>
              </button>
              <div v-else class="tile skeleton" :style="{ aspectRatio: t.ratio }" aria-hidden="true">
                <font-awesome-icon :icon="['fas', 'paw']" />
              </div>
            </template>
          </div>
        </div>
        <div v-else class="gallery-empty">
          <font-awesome-icon :icon="['fas', 'folder-open']" />
          <p>Пока нет артов с персонажем Taffy</p>
        </div>

        <div ref="sentinel" aria-hidden="true"></div>
      </div>
    </section>

    <StoryLightbox ref="lightbox" />
  </div>
</template>

<script setup>
import { ref, reactive, computed, onMounted, onBeforeUnmount, nextTick } from 'vue'
import StoryLightbox from '@/components/ui/StoryLightbox.vue'
import { character, palette, steps, FALLBACK_ARTS } from '@/data/taffy'
import { pluralize } from '@/utils/format'
import { soloArts } from '@/utils/soloArts'
import { furryApi } from '@/api'
import avatarImage from '@/assets/Image/Avatar.jpg'

const lastYear = Number(steps[steps.length - 1].year)
const broken = reactive({})
// фурсьют — воплощение финального дизайна, а не новая его версия
const drawnCount = computed(() => steps.filter(s => !s.suit).length)
const badge = (s, i) => (s.suit ? 'Фурсьют' : `v${i + 1}.0${s.final ? ' · финал' : ''}`)
const yearsActive = computed(() => new Date().getFullYear() - character.createdYear)

// ============================================
// АРТЫ ИЗ БД (+ запасная подборка из бакета)
// ============================================
const arts = ref([])
const loading = ref(true)

// Арты грузятся порциями и появляются по одному, уже с известными пропорциями:
// плитка не меняет размер и колонку, страница не прыгает
const BATCH = 12
const SKELETON_RATIOS = [3 / 4, 1, 4 / 5, 3 / 4, 1, 4 / 3, 4 / 5, 1]
const placed = ref([])
const pending = ref(8)
const sentinel = ref(null)
const galleryRef = ref(null)
const narrow = window.matchMedia('(max-width: 960px)')
const columnCount = ref(narrow.matches ? 2 : 4)
const onNarrow = e => (columnCount.value = e.matches ? 2 : 4)
let fetching = false
let alive = true
let moreObs

// каждая следующая плитка встаёт в самую короткую колонку
const columns = computed(() => {
  const cols = Array.from({ length: columnCount.value }, () => ({ height: 0, items: [] }))
  const put = item => {
    const col = cols.reduce((a, b) => (b.height < a.height ? b : a))
    col.items.push(item)
    col.height += 1 / item.ratio
  }
  placed.value.forEach(put)
  for (let n = 0; n < pending.value; n++) {
    put({ key: `skeleton-${n}`, ratio: SKELETON_RATIOS[n % SKELETON_RATIOS.length] })
  }
  return cols.map(c => c.items)
})

// пропорции картинки; зависшая или битая не должна держать очередь
const measure = src =>
  new Promise(resolve => {
    const img = new Image()
    const done = () => {
      clearTimeout(timer)
      resolve(img.naturalWidth ? img.naturalWidth / img.naturalHeight : 1)
    }
    const timer = setTimeout(done, 15000)
    img.onload = () => img.decode().then(done, done)
    img.onerror = done
    img.src = src
  })

// первая порция — как только показался раздел, следующие — у конца сетки
const nearEnd = () => {
  const el = placed.value.length ? sentinel.value : galleryRef.value
  return !!el && el.getBoundingClientRect().top < window.innerHeight + 1200
}

async function showMore() {
  if (fetching || loading.value) return
  fetching = true
  while (alive && placed.value.length < arts.value.length && nearEnd()) {
    const start = placed.value.length
    const batch = arts.value.slice(start, start + BATCH)
    pending.value = batch.length
    const ratios = batch.map(a => measure(a.thumbnail_url || a.image_url))
    for (const [n, art] of batch.entries()) {
      const ratio = await ratios[n]
      if (!alive) return
      placed.value.push({ key: art.id, art, index: start + n, ratio })
      pending.value--
      if (!reduceMotion) await new Promise(r => setTimeout(r, 35))
    }
    await nextTick()
  }
  fetching = false
}

async function loadArts() {
  try {
    const all = await furryApi.getFurryArts({ showNsfw: false, limit: 500, sort: 'newest' })
    const found = soloArts(all)
    arts.value = found.length ? found : FALLBACK_ARTS
  } catch (e) {
    console.error('Не удалось загрузить арты Taffy:', e)
    arts.value = FALLBACK_ARTS
  } finally {
    loading.value = false
    pending.value = Math.min(BATCH, arts.value.length)
    await nextTick()
    observeReveals()
    showMore()
  }
}

// Арты для коллажа и бегущей ленты в первом экране
const heroArts = computed(() => arts.value.slice(0, 2))
const stripArts = computed(() => arts.value.slice(2, 16))
// Половина ленты должна быть шире любого экрана, иначе справа появляется пустота
const STRIP_HALF = 32
const stripLoop = computed(() => {
  const list = stripArts.value
  if (!list.length) return []
  const half = Array.from({ length: Math.ceil(STRIP_HALF / list.length) }, () => list).flat()
  return [...half, ...half]
})
// Цвет главы — из палитры персонажа
const TONES = ['#9be04a', '#3ddc97', '#9fc4e8', '#ffb457', '#f2a03d', '#ff7b25', '#3ddc97']

// ============================================
// СЛАЙДЫ
// ============================================
const lightbox = ref(null)
const openLightbox = (list, index) => lightbox.value.open(list, index)

const stepSlides = computed(() =>
  steps
    .filter((s, i) => s.artwork && !broken[i])
    .map(s => ({ src: s.artwork, title: s.version, sub: s.year }))
)
const stepSlideIndex = computed(() => {
  const map = {}
  let n = 0
  steps.forEach((s, i) => {
    if (s.artwork && !broken[i]) map[i] = n++
  })
  return map
})
const artSlides = computed(() =>
  arts.value.map(a => ({ src: a.image_url, title: a.title, sub: a.artist_name ? `Автор: ${a.artist_name}` : '' }))
)

// ============================================
// HERO: параллакс свечения
// ============================================
const heroRef = ref(null)
const mouse = reactive({ x: 0, y: 0 })
const reduceMotion = typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches

function onHeroMove(e) {
  if (reduceMotion || !heroRef.value) return
  const r = heroRef.value.getBoundingClientRect()
  mouse.x = (e.clientX - r.left) / r.width - 0.5
  mouse.y = (e.clientY - r.top) / r.height - 0.5
}
const glowStyle = k => ({ transform: `translate(${mouse.x * 80 * k}px, ${mouse.y * 80 * k}px)` })

// ============================================
// ПАЛИТРА
// ============================================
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

// ============================================
// СКРОЛЛ: reveal, scroll-spy, прогресс
// ============================================
const ready = ref(false)
const chapterEls = []
const activeStep = ref(0)
const progress = ref(0)
let revealObs

function observeReveals() {
  if (!revealObs) return
  document.querySelectorAll('.taffy .reveal:not(.in)').forEach(el => revealObs.observe(el))
}

function onScroll() {
  const mid = window.innerHeight * 0.45
  let idx = 0
  chapterEls.forEach((el, i) => {
    if (el && el.getBoundingClientRect().top <= mid) idx = i
  })
  activeStep.value = idx

  const first = chapterEls[0]
  const last = chapterEls[chapterEls.length - 1]
  if (first && last) {
    const top = first.getBoundingClientRect().top + window.scrollY
    const bottom = last.getBoundingClientRect().bottom + window.scrollY
    const y = window.scrollY + mid
    progress.value = Math.min(1, Math.max(0, (y - top) / (bottom - top)))
  }
}

function scrollTo(id) {
  document.getElementById(id)?.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' })
}
function goToStep(i) {
  chapterEls[i]?.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'center' })
}

onMounted(() => {
  revealObs = new IntersectionObserver(
    entries => {
      entries.forEach(en => {
        if (en.isIntersecting) {
          en.target.classList.add('in')
          revealObs.unobserve(en.target)
        }
      })
    },
    { threshold: 0.12, rootMargin: '0px 0px -8% 0px' }
  )
  observeReveals()
  requestAnimationFrame(() => (ready.value = true))

  window.addEventListener('scroll', onScroll, { passive: true })
  onScroll()
  narrow.addEventListener('change', onNarrow)
  moreObs = new IntersectionObserver(entries => entries.some(en => en.isIntersecting) && showMore(), {
    rootMargin: '0px 0px 1200px 0px'
  })
  moreObs.observe(galleryRef.value)
  moreObs.observe(sentinel.value)
  loadArts()
})

onBeforeUnmount(() => {
  alive = false
  revealObs?.disconnect()
  moreObs?.disconnect()
  narrow.removeEventListener('change', onNarrow)
  clearTimeout(copyTimer)
  window.removeEventListener('scroll', onScroll)
})
</script>

<style scoped>
.taffy {
  --c-orange: var(--accent-orange);
  --c-green: var(--accent-green);
  --c-mint: #3ddc97;
  position: relative;
  color: var(--text-light);
  background: var(--bg-darker);
  overflow-x: clip;
}

.wrap {
  width: min(1180px, 100% - 3rem);
  margin-inline: auto;
}

.grad-text {
  background: linear-gradient(95deg, var(--c-orange), #ffc05a 45%, var(--c-mint));
  -webkit-background-clip: text;
  background-clip: text;
  color: transparent;
}

.eyebrow {
  margin: 0 0 0.75rem;
  font-size: 0.78rem;
  letter-spacing: 0.22em;
  text-transform: uppercase;
  color: var(--c-orange);
  font-weight: 600;
}

/* глобальные .section и .section-title рисуют карточку с рамкой — здесь страница сплошная */
.section,
.section:hover {
  margin: 0;
  padding: clamp(4rem, 8vw, 7rem) 0;
  background-color: transparent;
  border: 0;
  border-radius: 0;
  box-shadow: none;
  overflow: visible;
}
.section::before,
.section-title::after {
  display: none;
}
.section-title {
  display: block;
  margin: 0 0 2.5rem;
  padding: 0;
  font-size: clamp(2.2rem, 5vw, 4rem);
  font-weight: 800;
  line-height: 1.05;
  letter-spacing: -0.03em;
  background: none;
  color: var(--text-light);
  -webkit-text-fill-color: currentColor;
}
.section-title .grad-text {
  -webkit-text-fill-color: transparent;
}

/* ---------- reveal ---------- */
.reveal {
  opacity: 0;
  transform: translateY(26px);
  transition: opacity 0.8s var(--ease-out) var(--d, 0ms), transform 0.8s var(--ease-out) var(--d, 0ms);
}
.reveal.in,
.is-ready .hero .reveal {
  opacity: 1;
  transform: none;
}

/* ---------- buttons ---------- */
.btn {
  display: inline-flex;
  align-items: center;
  gap: 0.6rem;
  padding: 0.85rem 1.5rem;
  border-radius: var(--radius-pill);
  font-weight: 600;
  font-size: 0.95rem;
  text-decoration: none;
  border: 1px solid transparent;
  cursor: pointer;
  transition: transform 0.25s var(--ease-out), box-shadow 0.25s, background 0.25s, border-color 0.25s;
}
.btn:hover {
  transform: translateY(-2px);
}
.btn-primary {
  color: #101010;
  background: linear-gradient(95deg, var(--c-orange), #ffb457);
  box-shadow: 0 8px 28px rgb(var(--accent-orange-rgb) / 0.35);
}
.btn-primary:hover {
  box-shadow: 0 12px 36px rgb(var(--accent-orange-rgb) / 0.5);
}
.btn-ghost {
  color: var(--text-light);
  background: var(--surface-glass);
  border-color: var(--border-color-strong);
  backdrop-filter: blur(8px);
}
.btn-ghost:hover {
  background: var(--surface-glass-hover);
  border-color: rgb(var(--accent-orange-rgb) / 0.5);
}

/* ===================== HERO ===================== */
.hero {
  position: relative;
  min-height: calc(100svh - 4.4rem);
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 1.5rem 0 1.5rem;
  overflow: hidden;
  isolation: isolate;
  background:
    radial-gradient(1100px 700px at 18% 30%, rgb(var(--accent-orange-rgb) / 0.2), transparent 62%),
    radial-gradient(900px 600px at 95% 75%, rgb(61 220 151 / 0.16), transparent 62%),
    var(--bg-darker);
}
.hero-glow {
  position: absolute;
  border-radius: 50%;
  filter: blur(80px);
  opacity: 0.55;
  z-index: -1;
  transition: transform 0.6s var(--ease-out);
  will-change: transform;
}
.hero-glow-a {
  width: 520px;
  height: 520px;
  top: 8%;
  left: 52%;
  background: rgb(var(--accent-orange-rgb) / 0.45);
}
.hero-glow-b {
  width: 460px;
  height: 460px;
  bottom: 0;
  left: 6%;
  background: rgb(61 220 151 / 0.3);
}
.hero-grid {
  position: absolute;
  inset: 0;
  z-index: -1;
  background-image:
    linear-gradient(rgb(var(--white-rgb) / 0.04) 1px, transparent 1px),
    linear-gradient(90deg, rgb(var(--white-rgb) / 0.04) 1px, transparent 1px);
  background-size: 56px 56px;
  mask-image: radial-gradient(ellipse at 50% 40%, #000 20%, transparent 72%);
}
.hero-word {
  position: absolute;
  left: 50%;
  top: 1.5rem;
  transform: translateX(-50%);
  z-index: -1;
  font-size: clamp(9rem, 31vw, 29rem);
  font-weight: 900;
  line-height: 0.8;
  letter-spacing: -0.04em;
  color: transparent;
  -webkit-text-stroke: 1.5px rgb(var(--white-rgb) / 0.06);
  user-select: none;
  white-space: nowrap;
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
  animation: float 7s ease-in-out infinite;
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
  padding-bottom: 0.14em; /* хвосты y и f не обрезаются градиентом */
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
.hero-stats li:first-child {
  padding-left: 0;
  border-left: 0;
}
.hero-stats strong {
  display: block;
  font-size: 2.6rem;
  font-weight: 800;
  line-height: 1;
}
.hero-stats span {
  display: block;
  margin-top: 0.3rem;
  font-size: 0.85rem;
  color: var(--text-muted);
}
.hero-cta {
  display: flex;
  flex-wrap: wrap;
  gap: 0.75rem;
  margin-top: 2rem;
}

.strip {
  width: 100%;
  overflow: hidden;
  flex: none;
  mask-image: linear-gradient(90deg, transparent, #000 6%, #000 94%, transparent);
}
.strip-track {
  display: flex;
  width: max-content;
  animation: marquee 180s linear infinite;
  will-change: transform;
}
.strip-track img {
  display: block;
  flex: 0 0 auto;
  max-width: none;
  width: 128px;
  height: 128px;
  margin-right: 0.8rem;
  object-fit: cover;
  border-radius: var(--radius-md);
}

/* ===================== STORY ===================== */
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

/* ===================== EVOLUTION ===================== */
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

.chapters {
  position: relative;
  display: grid;
  gap: clamp(4rem, 8vw, 7rem);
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
.chapter {
  position: relative;
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
  gap: clamp(3rem, 8vw, 7rem);
  align-items: center;
  scroll-margin-top: 9rem;
}
.chapter.flip .chapter-media {
  order: 2;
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
.chapter.flip .chapter-media {
  justify-self: start;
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
/* арт виден целиком, поля заполняет его же размытая копия */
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
  background:
    radial-gradient(circle at 50% 35%, color-mix(in srgb, var(--tone) 30%, transparent), transparent 68%),
    #191919;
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

/* ===================== GALLERY ===================== */
.section.gallery {
  background: linear-gradient(180deg, var(--bg-darker), #181512 40%, var(--bg-darker));
}
.gallery-head {
  display: flex;
  justify-content: space-between;
  align-items: flex-end;
  flex-wrap: wrap;
  gap: 1rem;
  margin-bottom: 0.5rem;
}
.masonry {
  display: flex;
  align-items: flex-start;
  gap: 1rem;
}
.masonry-col {
  flex: 1;
  min-width: 0;
}
/* aspect-ratio и absolute у img приходят из .tile в Base.css (квадраты админки) */
.tile {
  position: relative;
  display: block;
  width: 100%;
  margin: 0 0 1rem;
  padding: 0;
  border: 1px solid var(--border-color);
  border-radius: var(--radius-md);
  overflow: hidden;
  break-inside: avoid;
  background: var(--card-bg);
  cursor: zoom-in;
  color: inherit;
  font: inherit;
  text-align: left;
}
.tile img {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
  transition: transform 0.8s var(--ease-out);
}
.tile:hover img {
  transform: scale(1.06);
}
.tile::after {
  content: '';
  position: absolute;
  inset: 0;
  border-radius: inherit;
  box-shadow: inset 0 0 0 1px transparent;
  transition: box-shadow 0.3s;
  pointer-events: none;
}
.tile:hover::after {
  box-shadow: inset 0 0 0 2px rgb(var(--accent-orange-rgb) / 0.7);
}
.tile-info {
  position: absolute;
  inset: auto 0 0 0;
  display: grid;
  gap: 0.15rem;
  padding: 2.5rem 1rem 0.9rem;
  background: linear-gradient(to top, rgb(0 0 0 / 0.82), transparent);
  opacity: 0;
  transform: translateY(8px);
  transition: opacity 0.3s, transform 0.3s var(--ease-out);
}
.tile:hover .tile-info,
.tile:focus-visible .tile-info {
  opacity: 1;
  transform: none;
}
.tile-info em {
  font-size: 0.82rem;
  font-style: normal;
  color: var(--c-orange);
}
/* появление: арт всплывает из размытия, по нему пробегает блик */
.arrive {
  animation: arrive 0.8s var(--ease-out) backwards;
}
.arrive::before {
  content: '';
  position: absolute;
  z-index: 1;
  inset: 0;
  background: linear-gradient(115deg, transparent 35%, rgb(255 255 255 / 0.35) 50%, transparent 65%);
  transform: translateX(-110%);
  animation: glint 0.9s ease-out 0.25s;
  pointer-events: none;
}
.skeleton {
  display: grid;
  place-items: center;
  cursor: default;
  font-size: 2rem;
  color: rgb(var(--accent-orange-rgb) / 0.45);
  border: 0;
  background: linear-gradient(100deg, #1c1a18 30%, #2b231c 45%, #1f2a22 55%, #1c1a18 70%);
  background-size: 250% 100%;
  animation: shimmer 1.6s linear infinite;
}
.skeleton svg {
  animation: paw 1.6s ease-in-out infinite;
}
.gallery-empty {
  padding: 4rem 1rem;
  text-align: center;
  color: var(--text-muted);
  font-size: 1.1rem;
}
.gallery-empty svg {
  font-size: 2.6rem;
  margin-bottom: 0.8rem;
  opacity: 0.5;
}


/* ===================== KEYFRAMES ===================== */
@keyframes float {
  50% {
    transform: translateY(-12px);
  }
}
@keyframes marquee {
  to {
    transform: translateX(-50%);
  }
}
@keyframes shimmer {
  from {
    background-position: 100% 0;
  }
  to {
    background-position: -150% 0;
  }
}
@keyframes arrive {
  from {
    opacity: 0;
    transform: translateY(28px) scale(0.94);
    filter: blur(12px);
  }
}
@keyframes glint {
  to {
    transform: translateX(110%);
  }
}
@keyframes paw {
  50% {
    transform: scale(1.18) rotate(-8deg);
    opacity: 0.5;
  }
}

/* ===================== RESPONSIVE ===================== */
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
  .story-grid,
  .chapter {
    grid-template-columns: 1fr;
  }
  .chapters::before,
  .chapter-node {
    display: none;
  }
  .chapter.flip .chapter-media {
    order: 0;
  }
  .chapter-media,
  .chapter.flip .chapter-media,
  .chapter-body {
    justify-self: center;
  }
}
@media (max-width: 560px) {
  .wrap {
    width: calc(100% - 2rem);
  }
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
  .strip-track img {
    width: 96px;
    height: 96px;
  }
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
  .masonry {
    gap: 0.7rem;
  }
  .tile {
    margin-bottom: 0.7rem;
  }
  .year-pill {
    min-height: 44px;
    display: inline-flex;
    align-items: center;
  }
}
@media (prefers-reduced-motion: reduce) {
  *,
  *::before,
  *::after {
    animation: none !important;
    transition-duration: 0.01ms !important;
  }
  .reveal {
    opacity: 1;
    transform: none;
  }
}
</style>
