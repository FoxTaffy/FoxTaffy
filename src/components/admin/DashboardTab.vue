<template>
  <section class="deck">
    <div class="deck-side">
      <div v-if="main" class="hero-card">
        <b>{{ main.count }}</b>
        <p>{{ main.text }}</p>
        <button type="button" class="btn" @click="$emit('open', main.tab, main.filter)">Разобрать <i class="fas fa-arrow-right"></i></button>
      </div>
      <div v-else class="hero-card is-ok">
        <b>{{ audit.health }}%</b>
        <p>артов размечено: теги, персонажи и имена в порядке</p>
      </div>

      <button v-for="issue in others" :key="issue.key" type="button" class="issue" @click="$emit('open', issue.tab, issue.filter)">
        <i :class="issue.icon"></i>
        <span class="grow"><b>{{ issue.count }}</b> {{ issue.text }}</span>
        <span><i class="fas fa-arrow-right"></i></span>
      </button>

      <div class="num-grid">
        <div v-for="tile in tiles" :key="tile.label" class="num"><b>{{ tile.value }}</b><span>{{ tile.label }}</span></div>
      </div>

      <section class="card stack">
        <h3>Загрузки за 12 месяцев</h3>
        <svg class="bars" viewBox="0 0 240 100" role="img" :aria-label="`Загрузки артов по месяцам, всего ${total}`">
          <g v-for="(month, i) in activity" :key="i">
            <rect :x="i * 20 + 2" :y="84 - barHeight(month.count)" width="16" :height="barHeight(month.count)" rx="3" />
            <text v-if="month.count" :x="i * 20 + 10" :y="80 - barHeight(month.count)">{{ month.count }}</text>
            <text class="is-label" :x="i * 20 + 10" y="96">{{ month.label.slice(0, 3) }}</text>
          </g>
        </svg>
      </section>

      <section class="card stack">
        <h3>Топ художников</h3>
        <div v-for="artist in topArtists" :key="artist.id" class="row">
          <AdminAvatar :src="artist.avatar_url" :name="artist.name" size="sm" />
          <span class="grow">{{ artist.name }}</span>
          <progress class="meter" :value="artist.count" :max="Math.max(topArtists[0]?.count, 1)"></progress>
          <b>{{ artist.count }}</b>
        </div>
      </section>

      <section class="card stack">
        <h3>Каталог</h3>
        <div class="row is-between"><span>SFW {{ stats.arts - stats.nsfw }} · NSFW {{ stats.nsfw }}</span><span class="text-muted">размечено {{ audit.health }}%</span></div>
        <progress class="meter" :value="audit.health" max="100"></progress>
        <div class="tag-row">
          <span v-for="tag in popularTags" :key="tag.id" class="tag">{{ tag.name }} · {{ tag.count }}</span>
        </div>
      </section>
    </div>

    <div class="mosaic is-featured">
      <button v-for="art in showcase" :key="art.id" type="button" class="tile" @click="$emit('open', 'gallery', 'all')">
        <img :src="art.thumbnail_url || art.image_url" :alt="art.title" loading="lazy">
        <span class="tile-caption"><b>{{ art.title }}</b><small>{{ art.artist_name || 'Без художника' }}</small></span>
      </button>
    </div>
  </section>
</template>

<script setup>
import { computed } from 'vue'
import { useCatalog } from '@/composables/useAdminCatalog.js'
import { useCatalogInsights } from '@/composables/useCatalogInsights.js'
import AdminAvatar from './AdminAvatar.vue'

defineEmits(['open'])

const SHOWCASE = 21

const catalog = useCatalog()
const { activity, topArtists, popularTags, audit } = useCatalogInsights(catalog)
const stats = catalog.stats

const main = computed(() => audit.value.issues[0])
const others = computed(() => audit.value.issues.slice(1))
// На витрине крупные превью, поэтому 18+ сюда не попадают
const showcase = computed(() => catalog.arts.value.filter(art => !art.is_nsfw).slice(0, SHOWCASE))

const total = computed(() => activity.value.reduce((sum, month) => sum + month.count, 0))
const peak = computed(() => Math.max(1, ...activity.value.map(month => month.count)))
const barHeight = (count) => Math.max(2, (count / peak.value) * 68)

const tiles = computed(() => [
  { label: 'артов', value: stats.value.arts },
  { label: 'авторов', value: stats.value.artists },
  { label: 'тегов', value: stats.value.tags },
  { label: 'персонажей', value: stats.value.characters }
])
</script>
