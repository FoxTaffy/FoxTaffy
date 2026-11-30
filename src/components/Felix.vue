<template>
  <div class="felix" :class="{ 'is-ready': ready }">
    <!-- Боковая навигация по главам -->
    <nav class="rail" aria-label="Разделы">
      <button
        v-for="item in navigationItems"
        :key="item.id"
        class="rail-item"
        :class="{ active: activeSection === item.id }"
        :title="item.label"
        @click="scrollTo(item.id)"
      >
        <span class="rail-label">{{ item.label }}</span>
        <span class="rail-dot"><font-awesome-icon :icon="ico(item.icon)" /></span>
      </button>
    </nav>

    <!-- ===================== HERO ===================== -->
    <header class="hero" ref="heroRef" @pointermove="onHeroMove">
      <div class="hero-glow hero-glow-a" :style="glowStyle(1)"></div>
      <div class="hero-glow hero-glow-b" :style="glowStyle(-1.6)"></div>
      <div class="hero-grid" aria-hidden="true"></div>
      <div class="hero-word" aria-hidden="true">LOVE</div>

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
            <li><strong>{{ factsData.length }}</strong><span>{{ pluralize(factsData.length, ['факт', 'факта', 'фактов']) }} о нас</span></li>
          </ul>

          <div class="hero-cta reveal" style="--d: 400ms">
            <a href="#beginning" class="btn btn-primary" @click.prevent="scrollTo('beginning')">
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

      <div class="strip" aria-hidden="true">
        <div class="strip-track">
          <!-- две одинаковые половины: сдвиг на -50% совпадает с началом, шва не видно -->
          <img v-for="(src, i) in stripLoop" :key="i" :src="src" alt="" />
        </div>
      </div>
    </header>

    <main>
      <!-- ===================== 01 НАЧАЛО ===================== -->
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
              <span class="moment-ico"><font-awesome-icon :icon="ico(m.icon)" /></span>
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

      <!-- ===================== 02 ПУТЕШЕСТВИЯ ===================== -->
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
              :class="{ active: activeTrip === i }"
              :title="j.title"
              @click="goToTrip(i)"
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
            :class="{ flip: i % 2 === 1, active: activeTrip === i, future: j.future }"
            :style="{ '--tone': TONES[i % TONES.length] }"
            :ref="el => (chapterEls[i] = el)"
          >
            <span class="chapter-node" aria-hidden="true"><font-awesome-icon :icon="['fas', 'heart']" /></span>

            <figure class="chapter-media reveal">
              <button class="media-frame" :aria-label="`Открыть фото: ${j.title}`" @click="openLightbox(journeySlides, i)">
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

      <!-- ===================== 03 ФЕЛЛИ ===================== -->
      <section id="felli" class="section felli">
        <div class="wrap">
          <p class="eyebrow reveal">Лис-енотовидный · воплощение нашей любви</p>
          <h2 class="section-title reveal">Наш сын <span class="grad-text">Фелли</span></h2>

          <div class="felli-grid">
            <figure class="felli-portrait reveal">
              <button class="felli-frame" :aria-label="`Открыть: ${currentFelly.title}`" @click="openLightbox(fellySlides, currentFellyIndex)">
                <img :src="currentFelly.src" class="media-backdrop" alt="" />
                <Transition name="swap" mode="out-in">
                  <img :key="currentFelly.src" :src="currentFelly.src" class="media-photo" :alt="currentFelly.title" />
                </Transition>
              </button>
              <div class="variants">
                <button
                  v-for="(a, i) in fellyArtworks"
                  :key="a.id"
                  class="variant"
                  :class="{ active: currentFellyIndex === i }"
                  :aria-label="a.title"
                  :title="a.title"
                  @click="currentFellyIndex = i"
                >
                  <img :src="a.src" :alt="a.title" loading="lazy" />
                </button>
              </div>
              <figcaption>
                <strong>{{ currentFelly.title }}</strong>
                <span>{{ currentFelly.caption }}</span>
                <small>Автор: {{ currentFelly.author }}</small>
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
                      <font-awesome-icon :icon="ico(ab.icon)" />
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

      <!-- ===================== 04 ГАЛЕРЕЯ ===================== -->
      <section id="gallery" class="section">
        <div class="wrap">
          <div class="gallery-head">
            <div>
              <p class="eyebrow reveal">{{ isGalleryLoading ? 'Загружаем воспоминания…' : `${galleryPhotos.length} ${pluralize(galleryPhotos.length, ['воспоминание', 'воспоминания', 'воспоминаний'])}` }}</p>
              <h2 class="section-title reveal">Галерея <span class="grad-text">воспоминаний</span></h2>
            </div>
            <router-link to="/gallery" class="btn btn-ghost reveal">
              <font-awesome-icon :icon="['fas', 'images']" />
              Полная галерея
            </router-link>
          </div>

          <div v-if="isGalleryLoading" class="masonry" aria-busy="true">
            <div
              v-for="n in 8"
              :key="n"
              class="tile skeleton"
              :style="{ aspectRatio: skelRatios[n % skelRatios.length] }"
            ></div>
          </div>

          <div v-else class="masonry">
            <button
              v-for="(p, i) in galleryPhotos"
              :key="i"
              class="tile reveal"
              :style="{ '--d': `${(i % 4) * 60}ms` }"
              @click="openLightbox(gallerySlides, i)"
            >
              <img :src="p.src" :alt="p.title" loading="lazy" />
              <span class="tile-info">
                <strong>{{ p.title }}</strong>
              </span>
            </button>
          </div>

          <p v-if="galleryError && !isGalleryLoading" class="gallery-note">
            <font-awesome-icon :icon="['fas', 'info-circle']" />
            Показываем избранные кадры: {{ galleryError === 'empty' ? 'в базе пока нет артов с Felix.' : 'галерею сейчас не удалось загрузить.' }}
          </p>
        </div>
      </section>

      <!-- ===================== 05 ФАКТЫ ===================== -->
      <section id="facts" class="section">
        <div class="wrap">
          <p class="eyebrow reveal">Интересные моменты нашей истории</p>
          <h2 class="section-title reveal">{{ factsData.length }} {{ pluralize(factsData.length, ['факт', 'факта', 'фактов']) }} <span class="grad-text">о нас</span></h2>

          <ol class="bento">
            <li
              v-for="(f, i) in factsData"
              :key="f.title"
              class="bento-card reveal"
              :class="{ wide: WIDE_FACTS.includes(i), solid: i in SOLID_FACTS }"
              :style="{ '--tone': SOLID_FACTS[i] || TONES[i % TONES.length], '--d': `${(i % 3) * 80}ms` }"
            >
              <span class="bento-num" aria-hidden="true">{{ String(i + 1).padStart(2, '0') }}</span>
              <span class="bento-ico"><font-awesome-icon :icon="ico(f.icon)" /></span>
              <h3>{{ f.title }}</h3>
              <p>{{ f.description }}</p>
            </li>
          </ol>
        </div>
      </section>

      <!-- ===================== 06 ПИСЬМО ===================== -->
      <section id="letter" class="section letter-section">
        <div class="wrap letter-wrap">
          <p class="eyebrow reveal">Письмо от сердца к сердцу</p>
          <h2 class="section-title reveal">Моя <span class="grad-text">половинка</span></h2>

          <div class="letter-stage reveal">
            <article class="letter">
              <span class="letter-seal" aria-hidden="true"><font-awesome-icon :icon="['fas', 'heart']" /></span>
              <h3 class="letter-to">Для Felix</h3>
              <p v-for="(p, i) in letterParagraphs" :key="i" class="letter-p">{{ p }}</p>
              <div class="letter-sign">
                <span>С любовью,</span>
                <strong>Fox Taffy</strong>
              </div>
            </article>
          </div>
        </div>
      </section>
    </main>

    <footer class="footer">
      <div class="wrap footer-in">
        <span>© {{ currentYear }} Fox Taffy · <a href="https://foxtaffy.gay" target="_blank" rel="noopener noreferrer">FoxTaffy.gay</a> · v.3.0</span>
        <span class="footer-sub">Сделано с любовью для лучшего человека в моей жизни 💕</span>
      </div>
    </footer>

    <StoryLightbox ref="lightbox" />
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onBeforeUnmount, nextTick } from 'vue'
import { useHead } from '@vueuse/head'
import { elapsedYearsMonths, pluralize } from '@/utils/format'
import StoryLightbox from '@/components/ui/StoryLightbox.vue'
import FelixImage from '@/assets/Felix/Felix.jpg'
import { furryApi } from '@/api'
import { navItems as navigationItems, journeys, felly, facts as factsData, letter as letterParagraphs, moments, momentQuote, HERO_IMAGE, MET_DATE, fallbackArts, seo } from '@/data/felix'

const heroImage = HERO_IMAGE
const currentYear = new Date().getFullYear()

useHead({
  title: seo.title,
  meta: [
    {
      name: 'description',
      content: seo.description
    },
    { name: 'keywords', content: seo.keywords },
    { property: 'og:title', content: seo.title },
    { property: 'og:description', content: 'Путь двух сердец: от Discord и CS:GO до путешествий, сына Фелли и жизни вместе.' },
    { property: 'og:image', content: FelixImage },
    { property: 'og:type', content: 'article' },
    { property: 'og:site_name', content: 'FoxTaffy.gay' },
    { name: 'twitter:card', content: 'summary_large_image' },
    { name: 'twitter:title', content: seo.title },
    { name: 'twitter:description', content: 'Наша история: встречи, путешествия, Фелли, факты и письмо от сердца ❤️' },
    { name: 'twitter:image', content: FelixImage }
  ],
  link: [{ rel: 'canonical', href: 'https://foxtaffy.gay/felix' }]
})

// "fas fa-heart" -> ['fas', 'heart'] для <font-awesome-icon>
const ico = cls => {
  const parts = cls.split(' ')
  return [parts[0], parts.find(p => p.startsWith('fa-') && p !== 'fa-fw').slice(3)]
}

// ============================================
// ДАННЫЕ (вынесены в src/data/felix.js)
// ============================================
const fellyArtworks = felly.artworks
const tripCount = journeys.filter(journey => !journey.future).length

const { years, months } = elapsedYearsMonths(MET_DATE)
const together = [
  `${years} ${pluralize(years, ['год', 'года', 'лет'])}`,
  months && `${months} ${pluralize(months, ['месяц', 'месяца', 'месяцев'])}`
].filter(Boolean).join(' и ')
const daysTogether = Math.floor((Date.now() - MET_DATE) / 86400000)

// Фото для полароидов в первом экране: сзади первая встреча, спереди мы в Гамбурге
const heroPhotos = ['trip-1', 'trip-8'].map(id => journeys.find(j => j.id === id))

// Оранжевый — Taffy, голубой — Felix, зелёный — Фелли
const ORANGE = '#ff9a3d'
const PINK = '#ff8fb1'
const VIOLET = '#b08cff'
const BLUE = '#6aa8ff'
const GREEN = '#3ddc97'
const TONES = [ORANGE, BLUE, PINK, '#9fc4e8', GREEN, VIOLET, '#ffb457', PINK]
const HERITAGE_TONES = [BLUE, ORANGE, GREEN]
// Сетка фактов: широкие и залитые цветом карточки (номера с нуля)
const WIDE_FACTS = [0, 5, 8]
const SOLID_FACTS = { 0: ORANGE, 5: BLUE, 8: PINK }

// ============================================
// СОСТОЯНИЕ СЕКЦИЙ
// ============================================
const currentFellyIndex = ref(0)
const currentFelly = computed(() => fellyArtworks[currentFellyIndex.value])

// ============================================
// ГАЛЕРЕЯ
// ============================================
const galleryPhotos = ref([])
const isGalleryLoading = ref(true)
const galleryError = ref(null)
const skelRatios = ['3/4', '1/1', '4/5', '4/3', '1/1', '3/4']

async function loadFelixGallery() {
  try {
    const all = await furryApi.getFurryArts({ limit: 500, showNsfw: false, sort: 'newest' })
    const arts = all.filter(
      a =>
        (a.characters || []).some(c => c.name?.toLowerCase().includes('felix')) ||
        (a.tags || []).some(t => t.toLowerCase() === 'felix')
    )
    if (arts.length) {
      return arts.map(a => ({
        src: a.thumbnail_url || a.image_url,
        full: a.image_url,
        title: a.title || 'Арт без названия',
        caption: a.title || ''
      }))
    }
    galleryError.value = 'empty'
  } catch (e) {
    console.error('Не удалось загрузить галерею Felix:', e)
    galleryError.value = 'error'
  }
  return fallbackArts.map(a => ({ src: a.src, full: a.full, title: a.title, caption: '' }))
}

// Бегущая лента первого экрана: фото поездок вперемешку с артами из галереи
const STRIP_HALF = 24
const stripLoop = computed(() => {
  const arts = galleryPhotos.value.slice(0, 12).map(p => p.src)
  const list = journeys.flatMap((j, i) => (arts[i] ? [j.image, arts[i]] : [j.image]))
  list.push(...arts.slice(journeys.length))
  const half = Array.from({ length: Math.ceil(STRIP_HALF / list.length) }, () => list).flat()
  return [...half, ...half]
})

// ============================================
// ЛАЙТБОКС
// ============================================
const lightbox = ref(null)
const openLightbox = (list, index) => lightbox.value.open(list, index)

const journeySlides = journeys.map(j => ({ src: j.image, title: j.title, sub: j.date }))
const fellySlides = fellyArtworks.map(a => ({ src: a.src, title: a.title, sub: `Автор: ${a.author}` }))
const gallerySlides = computed(() =>
  galleryPhotos.value.map(p => ({ src: p.full || p.src, title: p.title, sub: p.caption !== p.title ? p.caption : '' }))
)

// ============================================
// HERO: параллакс свечения
// ============================================
const heroRef = ref(null)
const mouse = ref({ x: 0, y: 0 })
const reduceMotion = typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches

function onHeroMove(e) {
  if (reduceMotion || !heroRef.value) return
  const r = heroRef.value.getBoundingClientRect()
  mouse.value = { x: (e.clientX - r.left) / r.width - 0.5, y: (e.clientY - r.top) / r.height - 0.5 }
}
const glowStyle = k => ({ transform: `translate(${mouse.value.x * 80 * k}px, ${mouse.value.y * 80 * k}px)` })

// ============================================
// СКРОЛЛ: reveal и активная глава
// ============================================
const ready = ref(false)
const activeSection = ref('beginning')
let revealObs
let sectionObs

// Путешествия: активная глава подсвечивается в ленте дат и на таймлайне
const chapterEls = []
const tripRail = ref(null)
const activeTrip = ref(0)

function onScroll() {
  const mid = window.innerHeight * 0.55
  let idx = 0
  chapterEls.forEach((el, i) => {
    if (el && el.getBoundingClientRect().top <= mid) idx = i
  })
  if (idx === activeTrip.value) return
  activeTrip.value = idx
  // на узком экране лента дат прокручивается сама
  const rail = tripRail.value
  const pill = rail?.children[idx]
  if (pill) rail.scrollTo({ left: pill.offsetLeft - (rail.clientWidth - pill.offsetWidth) / 2, behavior: reduceMotion ? 'auto' : 'smooth' })
}

function goToTrip(i) {
  chapterEls[i]?.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'center' })
}

function observeReveals() {
  if (!revealObs) return
  document.querySelectorAll('.felix .reveal:not(.in)').forEach(el => revealObs.observe(el))
}

function scrollTo(id) {
  document.getElementById(id)?.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' })
}

onMounted(async () => {
  revealObs = new IntersectionObserver(
    entries =>
      entries.forEach(en => {
        if (en.isIntersecting) {
          en.target.classList.add('in')
          revealObs.unobserve(en.target)
        }
      }),
    { threshold: 0.12, rootMargin: '0px 0px -8% 0px' }
  )
  sectionObs = new IntersectionObserver(
    entries =>
      entries.forEach(en => {
        if (en.isIntersecting) activeSection.value = en.target.id
      }),
    { rootMargin: '-45% 0px -50% 0px' }
  )
  observeReveals()
  navigationItems.forEach(n => {
    const el = document.getElementById(n.id)
    if (el) sectionObs.observe(el)
  })
  requestAnimationFrame(() => (ready.value = true))
  window.addEventListener('scroll', onScroll, { passive: true })
  onScroll()

  galleryPhotos.value = await loadFelixGallery()
  isGalleryLoading.value = false
  await nextTick()
  observeReveals()
})

onBeforeUnmount(() => {
  revealObs?.disconnect()
  sectionObs?.disconnect()
  window.removeEventListener('scroll', onScroll)
})
</script>

<style scoped>
.felix {
  --c-orange: var(--accent-orange);
  --c-pink: #ff8fb1;
  --c-violet: #b08cff;
  --c-blue: #6aa8ff;
  --c-green: #3ddc97;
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
  background: linear-gradient(95deg, var(--c-orange), var(--c-pink) 40%, var(--c-violet) 75%, var(--c-blue));
  -webkit-background-clip: text;
  background-clip: text;
  color: transparent;
}

.eyebrow {
  margin: 0 0 0.75rem;
  font-size: 0.78rem;
  letter-spacing: 0.22em;
  text-transform: uppercase;
  color: var(--c-pink);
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
  background: linear-gradient(95deg, var(--c-orange), var(--c-pink));
  box-shadow: 0 8px 28px rgb(255 143 177 / 0.35);
}
.btn-ghost {
  color: var(--text-light);
  background: var(--surface-glass);
  border-color: var(--border-color-strong);
  backdrop-filter: blur(8px);
}
.btn-ghost:hover {
  background: var(--surface-glass-hover);
  border-color: rgb(255 143 177 / 0.5);
}

/* ---------- боковая навигация ---------- */
.rail {
  position: fixed;
  right: 1.1rem;
  top: 50%;
  transform: translateY(-50%);
  z-index: 40;
  display: grid;
  gap: 0.35rem;
}
.rail-item {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 0.6rem;
  padding: 0;
  border: 0;
  background: transparent;
  color: var(--text-muted);
  cursor: pointer;
}
.rail-label {
  padding: 0.3rem 0.7rem;
  border-radius: var(--radius-pill);
  font-size: 0.78rem;
  font-weight: 600;
  background: rgb(18 18 18 / 0.85);
  border: 1px solid var(--border-color-strong);
  backdrop-filter: blur(8px);
  opacity: 0;
  transform: translateX(8px);
  transition: opacity 0.25s, transform 0.25s var(--ease-out);
  pointer-events: none;
  white-space: nowrap;
}
.rail-item:hover .rail-label {
  opacity: 1;
  transform: none;
}
.rail-dot {
  width: 34px;
  height: 34px;
  display: grid;
  place-items: center;
  border-radius: 50%;
  font-size: 0.8rem;
  background: rgb(18 18 18 / 0.7);
  border: 1px solid var(--border-color-strong);
  backdrop-filter: blur(8px);
  transition: all 0.25s var(--ease-out);
}
.rail-item.active .rail-dot {
  color: #101010;
  background: linear-gradient(135deg, var(--c-orange), var(--c-pink));
  border-color: transparent;
  box-shadow: 0 0 22px rgb(255 143 177 / 0.5);
  transform: scale(1.12);
}

/* ===================== HERO ===================== */
.hero {
  position: relative;
  min-height: calc(100svh - 4.4rem);
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 1.25rem 0;
  overflow: hidden;
  isolation: isolate;
  background:
    radial-gradient(1000px 700px at 12% 25%, rgb(var(--accent-orange-rgb) / 0.2), transparent 62%),
    radial-gradient(900px 650px at 92% 45%, rgb(106 168 255 / 0.2), transparent 62%),
    radial-gradient(800px 500px at 55% 100%, rgb(255 143 177 / 0.16), transparent 62%),
    var(--bg-darker);
}
.hero-glow {
  position: absolute;
  border-radius: 50%;
  filter: blur(80px);
  opacity: 0.5;
  z-index: -1;
  transition: transform 0.6s var(--ease-out);
  will-change: transform;
}
.hero-glow-a {
  width: 460px;
  height: 460px;
  top: 8%;
  left: 55%;
  background: rgb(255 143 177 / 0.4);
}
.hero-glow-b {
  width: 420px;
  height: 420px;
  bottom: 5%;
  left: 4%;
  background: rgb(176 140 255 / 0.3);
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
  font-size: clamp(9rem, 34vw, 32rem);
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
.hero-stats li:first-child {
  padding-left: 0;
  border-left: 0;
}
.hero-stats strong {
  display: block;
  font-size: 2.5rem;
  font-weight: 800;
  line-height: 1;
  font-variant-numeric: tabular-nums;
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
  margin-top: 1.8rem;
}

/* ---------- коллаж ---------- */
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
  animation: float 7s ease-in-out infinite;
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
  animation: beat 2.4s ease-in-out infinite;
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

/* ===================== 01 НАЧАЛО ===================== */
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
  background:
    radial-gradient(420px 260px at 100% 0%, color-mix(in srgb, var(--tone) 26%, transparent), transparent 70%),
    #191919;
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

.big-quote {
  max-width: 52rem;
  margin: clamp(3.5rem, 7vw, 5.5rem) auto 0;
  text-align: center;
}
.big-quote::before {
  content: '“';
  display: block;
  font-size: 7rem;
  line-height: 0.6;
  font-family: Georgia, serif;
  color: var(--c-pink);
}
.big-quote p {
  margin: 0 0 1rem;
  font-size: clamp(1.5rem, 3.2vw, 2.4rem);
  font-weight: 700;
  line-height: 1.35;
  letter-spacing: -0.02em;
  text-wrap: balance;
}
.big-quote cite {
  color: var(--text-muted);
}

/* ===================== 02 ПУТЕШЕСТВИЯ ===================== */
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
  margin-left: -1px;
  border-left: 2px dashed rgb(var(--white-rgb) / 0.16);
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
.chapter.flip .chapter-media {
  justify-self: start;
}
/* снимок-полароид, слегка наклонённый */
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
/* фото видно целиком, поля заполняет его же размытая копия */
.media-window img,
.felli-frame img {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
}
.media-backdrop {
  object-fit: cover;
  filter: blur(26px) brightness(0.6) saturate(1.3);
  transform: scale(1.2);
}
.media-photo {
  object-fit: contain;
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
.chapter.future .media-photo,
.chapter.future .media-backdrop {
  filter: saturate(0.55) brightness(0.85);
}
.chapter.future .media-backdrop {
  filter: blur(26px) brightness(0.45);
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

/* ===================== 03 ФЕЛЛИ ===================== */
.section.felli,
.section.felli:hover {
  background-image:
    radial-gradient(900px 600px at 0% 20%, rgb(61 220 151 / 0.16), transparent 65%),
    radial-gradient(800px 600px at 100% 80%, rgb(106 168 255 / 0.13), transparent 65%);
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
.felli-portrait figcaption small {
  color: var(--c-green);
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

/* ===================== 04 ГАЛЕРЕЯ ===================== */
.gallery-head {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  justify-content: space-between;
  gap: 1rem;
  margin-bottom: 2.5rem;
}
.gallery-head .section-title {
  margin: 0;
}
.masonry {
  column-count: 4;
  column-gap: 1rem;
}
/* aspect-ratio и absolute у img приходят из .tile в Base.css (квадраты админки) */
.tile {
  position: relative;
  display: block;
  aspect-ratio: auto;
  width: 100%;
  margin: 0 0 1rem;
  padding: 0;
  border: 0;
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
  position: static;
  display: block;
  width: 100%;
  height: auto;
  transition: transform 0.8s var(--ease-out);
}
.tile:hover img {
  transform: scale(1.06);
}
.tile-info {
  position: absolute;
  inset: auto 0 0 0;
  padding: 2.5rem 1rem 0.9rem;
  background: linear-gradient(to top, rgb(0 0 0 / 0.84), transparent);
  opacity: 0;
  transform: translateY(8px);
  transition: opacity 0.3s, transform 0.3s var(--ease-out);
}
.tile:hover .tile-info,
.tile:focus-visible .tile-info {
  opacity: 1;
  transform: none;
}
.skeleton {
  min-height: 0;
  background: linear-gradient(100deg, var(--card-bg) 30%, var(--card-hover) 50%, var(--card-bg) 70%);
  background-size: 200% 100%;
  animation: shimmer 1.4s linear infinite;
}
.gallery-note {
  margin: 1rem 0 0;
  text-align: center;
  font-size: 0.88rem;
  color: var(--text-muted);
}

/* ===================== 05 ФАКТЫ ===================== */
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
  background:
    radial-gradient(260px 180px at 100% 0%, color-mix(in srgb, var(--tone) 18%, transparent), transparent 70%),
    #191919;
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

/* ===================== 06 ПИСЬМО ===================== */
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
  background:
    repeating-linear-gradient(transparent 0 2.2rem, rgb(120 90 70 / 0.07) 2.2rem calc(2.2rem + 1px)),
    #f8f2e9;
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
  animation: beat 2.4s ease-in-out infinite;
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

/* ===================== FOOTER ===================== */
.felix .footer {
  margin: 0;
  padding: 2rem 0 2.6rem;
  border-top: 1px solid var(--border-color);
  color: var(--text-muted);
  font-size: 0.88rem;
  text-align: left;
}
.footer-in {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  gap: 0.6rem 2rem;
}
.felix .footer a {
  color: var(--c-orange);
  text-decoration: none;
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
  to {
    background-position: -200% 0;
  }
}
@keyframes beat {
  0%,
  30%,
  100% {
    transform: scale(1);
  }
  15% {
    transform: scale(1.14);
  }
  45% {
    transform: scale(1.08);
  }
}

/* ===================== RESPONSIVE ===================== */
@media (max-width: 1320px) {
  .rail {
    display: none;
  }
}
@media (max-width: 960px) {
  .hero-inner,
  .moments,
  .felli-grid {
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
  .masonry {
    column-count: 2;
  }
  .bento {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  .chapters::before,
  .chapter-node {
    display: none;
  }
  .chapter {
    grid-template-columns: minmax(0, 1fr);
    gap: 2rem;
  }
  .chapter.flip .chapter-media {
    order: 0;
  }
  .chapter .chapter-media,
  .chapter-body {
    justify-self: center;
  }
}
@media (max-width: 560px) {
  .wrap,
  .hero-inner,
  .trip-rail-inner {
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
  .masonry {
    column-gap: 0.7rem;
  }
  .tile {
    margin-bottom: 0.7rem;
  }
  .bento {
    grid-template-columns: minmax(0, 1fr);
  }
  .bento-card.wide {
    grid-column: auto;
  }
  .letter-seal {
    right: -0.4rem;
    width: 64px;
    height: 64px;
    font-size: 1.7rem;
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
