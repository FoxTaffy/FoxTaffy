<template>
  <div class="showcase">
    <div v-if="loading" class="state-box" aria-busy="true">
      <i class="fas fa-spinner"></i>
      <p>Загружаем мероприятие…</p>
    </div>

    <div v-else-if="error" class="state-box" role="alert">
      <i class="fas fa-exclamation-triangle"></i>
      <h3>Ошибка загрузки</h3>
      <p>{{ error }}</p>
      <router-link to="/events" class="btn btn-primary">К мероприятиям</router-link>
    </div>

    <template v-else-if="event">
      <header class="stage">
        <div v-if="banner" class="poster">
          <img :src="banner" alt="">
          <img :src="banner" :alt="event.name">
        </div>
        <div v-else class="poster-empty"></div>
        <router-link to="/events" class="btn btn-sm">← Все мероприятия</router-link>
        <div class="stage-caption">
          <h1>{{ event.name }}</h1>
          <p v-if="event.subtitle">{{ event.subtitle }}</p>
          <p>
            <span>{{ dates }}</span>
            <span v-if="event.location || event.city">{{ event.location || event.city }}</span>
            <span v-if="event.attendees_count">{{ event.attendees_count }}+ участников</span>
          </p>
        </div>
      </header>

      <div class="deck is-content-first">
        <aside class="deck-side">
          <div v-if="upcoming" class="hero-card is-ok">
            <h2>{{ countdown }}</h2>
            <p>{{ statusLabels.join(' · ') || 'до начала' }}</p>
            <div class="btn-actions">
              <button type="button" class="btn" @click="addToCalendar">В календарь</button>
              <a v-if="officialSite" class="btn" :href="officialSite" target="_blank" rel="noopener noreferrer">Сайт</a>
            </div>
          </div>
          <div v-else-if="visibleRatings.length" class="hero-card">
            <b>{{ calculatedOverallRating }}</b>
            <p>из 5 — моя оценка</p>
            <p v-if="statusLabels.length">{{ statusLabels.join(' · ') }}</p>
          </div>
          <div v-else class="hero-card">
            <h2>{{ isEventWithoutReview ? 'Обзор готовится' : 'Прошло' }}</h2>
            <p>{{ statusLabels.join(' · ') || 'Впечатления и фото появятся позже.' }}</p>
          </div>

          <div v-if="visibleRatings.length" class="card score-list">
            <div v-for="rating in visibleRatings" :key="rating.key" class="score">
              <span>{{ rating.label }}</span>
              <progress class="meter" :value="rating.value" max="5"></progress>
              <b>{{ rating.value }}</b>
            </div>
          </div>

          <div class="card stack">
            <dl class="facts">
              <template v-if="event.city"><dt>Город</dt><dd>{{ event.city }}</dd></template>
              <template v-if="event.event_type"><dt>Тип</dt><dd>{{ getEventTypeName(event.event_type) }}</dd></template>
              <template v-if="event.attendees_count"><dt>Участников</dt><dd>{{ event.attendees_count }}</dd></template>
              <template v-if="event.expected_visitors"><dt>Ожидалось</dt><dd>{{ event.expected_visitors }}</dd></template>
              <template v-if="parsedAttendanceStatus.roles.length"><dt>Моя роль</dt><dd>{{ parsedAttendanceStatus.roles.map(getRoleName).join(', ') }}</dd></template>
            </dl>
            <div v-if="eventFeatures.length" class="tag-row">
              <span v-for="feature in eventFeatures" :key="feature.id" class="tag">{{ feature.title }}</span>
            </div>
            <div v-if="officialSite || safeLinks.length" class="btn-actions">
              <a v-if="officialSite" class="btn btn-sm" :href="officialSite" target="_blank" rel="noopener noreferrer">{{ getWebsiteDomain(officialSite) }}</a>
              <a v-for="link in safeLinks" :key="link.id" class="btn btn-sm" :href="link.url" target="_blank" rel="noopener noreferrer">{{ link.title }}</a>
            </div>
          </div>
        </aside>

        <div class="deck-main">
          <blockquote v-if="cleanReviewText" class="quote-card">{{ cleanReviewText }}</blockquote>

          <div v-if="hasProsOrCons" class="verdict">
            <div v-if="event.pros?.length" class="card">
              <h3>Понравилось</h3>
              <ul><li v-for="(pro, i) in event.pros" :key="i">{{ pro }}</li></ul>
            </div>
            <div v-if="event.cons_text?.length" class="card is-cons">
              <h3>Не понравилось</h3>
              <ul><li v-for="(con, i) in event.cons_text" :key="i">{{ con }}</li></ul>
            </div>
          </div>

          <template v-if="photos.length">
            <div class="group-head">
              <h2>Фото</h2>
              <button type="button" class="link-btn" @click="openPhotoGallery">весь альбом · {{ photos.length }}</button>
            </div>
            <div class="mosaic is-featured photo-wall">
              <button v-for="(photo, index) in wallPhotos" :key="photo.id" type="button" class="tile" :aria-label="photo.caption || `Фото ${index + 1}`" @click="openPhotoAtIndex(index)">
                <img :src="index === 0 ? photo.image_url : photo.thumbnail_url || photo.image_url" alt="" loading="lazy">
              </button>
              <button v-if="photos.length > wallPhotos.length" type="button" class="tile tile-more" @click="openPhotoGallery">+{{ photos.length - wallPhotos.length }}</button>
            </div>
          </template>

          <div class="card stack">
            <h3>О мероприятии</h3>
            <div v-if="event.description" class="prose" v-html="sanitizedDescription"></div>
            <p v-else class="prose">Описание пока не добавлено.</p>
          </div>

          <div v-if="showPurchases && (purchases.length || event.purchases_summary)" class="card stack">
            <div class="row is-between is-wrap">
              <h3>Покупки</h3>
              <b v-if="purchases.length">{{ formatMoney(totalSpent) }}</b>
            </div>
            <p v-if="event.purchases_summary" class="prose">{{ event.purchases_summary }}</p>
            <div v-if="purchases.length" class="people">
              <div v-for="purchase in purchases" :key="purchase.id" class="person">
                <img v-if="purchase.image_url" class="thumb" :src="purchase.image_url" alt="">
                <div>
                  <b>{{ purchase.item_name }}</b>
                  <p>{{ [formatMoney(purchase.price), purchase.vendor_name, purchase.category && getCategoryName(purchase.category), purchase.purchased_at && formatPurchaseDate(purchase.purchased_at)].filter(Boolean).join(' · ') }}</p>
                  <p v-if="purchase.description">{{ purchase.description }}</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </template>

    <div v-if="showPhotoGallery" class="album" role="dialog" aria-modal="true" aria-label="Фотоальбом">
      <div class="row is-between">
        <h2>Фотоальбом · {{ photos.length }}</h2>
        <button type="button" class="btn btn-sm" @click="closePhotoGallery">Закрыть</button>
      </div>
      <div class="mosaic">
        <button v-for="(photo, index) in photos" :key="photo.id" type="button" class="tile" :aria-label="photo.caption || `Фото ${index + 1}`" @click="openPhotoAtIndex(index)">
          <img :src="photo.thumbnail_url || photo.image_url" alt="" loading="lazy">
        </button>
      </div>
    </div>

    <div v-if="selectedPhotoIndex !== null" class="lightbox-overlay" role="dialog" aria-modal="true" @click.self="closePhotoModal">
      <img class="lightbox-image" :src="photos[selectedPhotoIndex].image_url" :alt="photos[selectedPhotoIndex].caption || event.name">
      <button type="button" class="lightbox-close" aria-label="Закрыть" @click="closePhotoModal"><i class="fas fa-times"></i></button>
      <button v-if="selectedPhotoIndex > 0" type="button" class="icon-btn lightbox-nav prev" aria-label="Предыдущее фото" @click="selectedPhotoIndex--"><i class="fas fa-chevron-left"></i></button>
      <button v-if="selectedPhotoIndex < photos.length - 1" type="button" class="icon-btn lightbox-nav next" aria-label="Следующее фото" @click="selectedPhotoIndex++"><i class="fas fa-chevron-right"></i></button>
      <p class="lightbox-caption">{{ selectedPhotoIndex + 1 }} / {{ photos.length }}</p>
    </div>
  </div>
</template>

<script>
import { furryApi } from '@/api'
import { sanitizeHtml, stripHtml } from '@/utils/html'
import { ATTENDANCE, buildIcs, countdownLabel, eventDates, isUpcoming, parseAttendance, safeHttpUrl } from '@/utils/eventUtils.js'
import { ROLE_STATUSES } from '@/composables/useEventForm.js'

export default {
  name: 'EventDetailPage',
  data() {
    return {
      // Основные данные
      event: null,
      links: [],
      photos: [],
      purchases: [],

      // Состояние
      loading: true,
      error: null,
      selectedPhotoIndex: null,
      showPhotoGallery: false,
    }
  },
  
  computed: {
    upcoming() {
      return isUpcoming(this.event)
    },
    dates() {
      return eventDates(this.event)
    },
    countdown() {
      return countdownLabel(this.event)
    },
    banner() {
      return this.event?.meta_image || this.event?.avatar_url || null
    },
    statusLabels() {
      return parseAttendance(this.event?.attendance_status).map(key => ATTENDANCE[key].label)
    },
    officialSite() {
      return safeHttpUrl(this.event?.official_website)
    },
    safeLinks() {
      return this.links.filter(link => safeHttpUrl(link.url))
    },
    // Первые снимки на стене, остальные — в альбоме
    wallPhotos() {
      return this.photos.slice(0, this.photos.length > 12 ? 11 : 12)
    },
    sanitizedDescription() {
      return sanitizeHtml(this.event?.description)
    },

    // Проверка событий без обзора (показываем предупреждение, но не блокируем доступ)
    isEventWithoutReview() {
      if (!this.event) return false
      const isPast = !isUpcoming(this.event)
      if (!isPast) return false

      // Обзор считается написанным если review_completed=true ИЛИ есть рейтинги
      const hasRatings = this.event.rating_organization || this.event.rating_program ||
                         this.event.rating_atmosphere || this.event.rating_location ||
                         this.event.rating_participants || this.event.rating_food || this.event.my_rating

      return !this.event.review_completed && !hasRatings
    },

    totalSpent() {
      return this.purchases.reduce((sum, purchase) => sum + (parseFloat(purchase.price) || 0), 0)
    },
    showPurchases() {
      return this.event && (this.event.event_type === 'festival' || this.event.event_type === 'market')
    },
    // Особенности мероприятия из boolean полей
    eventFeatures() {
      if (!this.event) return []
      const features = []
      if (this.event.has_dealers_den) {
        features.push({ id: 'dealers_den', title: 'Торговая зона', icon: 'fas fa-store' })
      }
      if (this.event.has_art_show) {
        features.push({ id: 'art_show', title: 'Арт-выставка', icon: 'fas fa-palette' })
      }
      if (this.event.has_fursuit_parade) {
        features.push({ id: 'fursuit_parade', title: 'Фурсьют-парад', icon: 'fas fa-paw' })
      }
      return features
    },
    hasProsOrCons() {
      return this.event && (
        (this.event.pros && this.event.pros.length > 0) ||
        (this.event.cons_text && this.event.cons_text.length > 0)
      )
    },
    parsedAttendanceStatus() {
      const list = parseAttendance(this.event?.attendance_status)
      return { status: list[0] || null, roles: list.filter(key => ROLE_STATUSES.includes(key)) }
    },
    calculatedOverallRating() {
      if (!this.event) return '0.0'
      const ratings = this.visibleRatings.map(r => r.value).filter(v => v !== null && v > 0)

      if (ratings.length === 0) return '0.0'
      const avg = ratings.reduce((sum, r) => sum + r, 0) / ratings.length
      return avg.toFixed(1)
    },

    cleanReviewText() {
      if (!this.event || !this.event.my_review) return ''
      return this.stripHtml(this.event.my_review)
        .replace(/\r\n/g, '\n')
        .replace(/\r/g, '\n')
    },

    // Категории рейтинга в зависимости от типа мероприятия
    visibleRatings() {
      if (!this.event) return []

      const type = this.event.event_type
      const allRatings = [
        { key: 'organization', label: 'Организация', value: this.event.rating_organization },
        { key: 'program', label: 'Программа', value: this.event.rating_program },
        { key: 'atmosphere', label: 'Атмосфера', value: this.event.rating_atmosphere },
        { key: 'location', label: 'Локация', value: this.event.rating_location },
        { key: 'participants', label: 'Участники', value: this.event.rating_participants },
        { key: 'food', label: 'Питание', value: this.event.rating_food }
      ]

      // Фильтруем по типу мероприятия
      let excludeKeys = []

      if (type === 'market') {
        // На маркетах нет программы и питания
        excludeKeys = ['program', 'food']
      } else if (type === 'festival') {
        // На фестивалях обычно нет организованного питания
        excludeKeys = ['food']
      } else if (type === 'party') {
        // На вечеринках нет программы (только музыка/танцы)
        excludeKeys = ['program']
      } else if (type === 'meetup') {
        // На встречах нет программы и питания
        excludeKeys = ['program', 'food']
      }

      return allRatings.filter(r => !excludeKeys.includes(r.key) && r.value)
    }
  },
  
  async mounted() {
    await this.loadEventData()

    window.addEventListener('keydown', this.handleKeydown)
  },
  
  methods: {
    async loadEventData() {
      try {
        this.loading = true
        this.error = null

        const slugOrId = this.$route.params.slug
        console.log('🔍 Загружаем данные для мероприятия:', slugOrId)

        // Проверяем, является ли параметр UUID (ID) или slug
        const isUUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(slugOrId)

        // Загружаем основные данные мероприятия
        if (isUUID) {
          // Загружаем по ID
          this.event = await furryApi.getEventById(slugOrId)
        } else {
          // Загружаем по slug
          this.event = await furryApi.getEventBySlug(slugOrId)
        }

        if (!this.event) {
          throw new Error('Мероприятие не найдено')
        }
        
        console.log('✅ Мероприятие загружено:', this.event.name)
        
        // Загружаем связанные данные параллельно
        const [linksData, photosData, purchasesData] = await Promise.allSettled([
          furryApi.getEventLinks(this.event.id),
          furryApi.getEventPhotos(this.event.id),
          furryApi.getEventPurchases(this.event.id)
        ])
        
        // Обрабатываем результаты
        this.links = linksData.status === 'fulfilled' ? linksData.value : []
        this.photos = photosData.status === 'fulfilled' ? photosData.value : []
        this.purchases = purchasesData.status === 'fulfilled' ? purchasesData.value : []

        console.log('✅ Связанные данные загружены:', {
          links: this.links.length,
          photos: this.photos.length,
          purchases: this.purchases.length
        })
        
        // Устанавливаем заголовок страницы
        document.title = `${this.event.name} | FoxTaffy.gay`
        
      } catch (error) {
        console.error('❌ Ошибка загрузки мероприятия:', error)
        this.error = error.message
      } finally {
        this.loading = false
      }
    },
    
    getRoleName(role) {
      const roleMap = {
        vip: 'VIP',
        sponsor: 'Спонсор',
        volunteer: 'Волонтёр'
      }
      return roleMap[role] || role
    },

    stripHtml,

    addToCalendar() {
      const ics = buildIcs(this.event)
      if (!ics) return
      const url = URL.createObjectURL(new Blob([ics], { type: 'text/calendar;charset=utf-8' }))
      Object.assign(document.createElement('a'), { href: url, download: `${this.event.slug || this.event.id}.ics` }).click()
      URL.revokeObjectURL(url)
    },

    getEventTypeName(eventType) {
      const typeMap = {
        convention: 'Конвент',
        market: 'Маркет',
        festival: 'Фестиваль',
        meetup: 'Встреча',
        exhibition: 'Выставка',
        party: 'Вечеринка',
        online: 'Онлайн',
        other: 'Другое'
      }
      return typeMap[eventType] || eventType
    },

    getWebsiteDomain(url) {
      try {
        const domain = new URL(url).hostname
        return domain.replace('www.', '')
      } catch {
        return url
      }
    },
    
    formatMoney(amount) {
      if (!amount) return '0 ₽'
      const numAmount = typeof amount === 'string' ? parseFloat(amount) : amount
      if (isNaN(numAmount)) return '0 ₽'
      return `${numAmount.toLocaleString('ru-RU')} ₽`
    },

    formatPurchaseDate(dateString) {
      const date = new Date(dateString)
      return date.toLocaleDateString('ru-RU', {
        day: 'numeric',
        month: 'short'
      })
    },

    getCategoryName(category) {
      const categories = {
        art: 'Арт',
        badge: 'Бейдж',
        fursuit: 'Фурсьют',
        accessory: 'Аксессуары',
        plushie: 'Плюшевая игрушка',
        figurine: 'Фигурка',
        book: 'Книга',
        sticker: 'Наклейка',
        pin: 'Значок',
        clothing: 'Одежда',
        jewelry: 'Украшение',
        keychain: 'Брелок',
        poster: 'Постер',
        food: 'Еда',
        ticket: 'Билет',
        merch: 'Мерчандайз',
        craft: 'Рукоделие',
        tech: 'Техника',
        other: 'Другое'
      }
      return categories[category] || category
    },
    
    // Работа с фотографиями
    openPhotoGallery() {
      this.showPhotoGallery = true
      document.body.style.overflow = 'hidden'
    },

    closePhotoGallery() {
      this.showPhotoGallery = false
      document.body.style.overflow = ''
    },

    openPhotoAtIndex(index) {
      this.selectedPhotoIndex = index
      document.body.style.overflow = 'hidden'
    },

    closePhotoModal() {
      this.selectedPhotoIndex = null
      document.body.style.overflow = this.showPhotoGallery ? 'hidden' : ''
    },

    handleKeydown(e) {
      if (this.selectedPhotoIndex === null) {
        if (e.key === 'Escape' && this.showPhotoGallery) this.closePhotoGallery()
        return
      }

      if (e.key === 'ArrowLeft' && this.selectedPhotoIndex > 0) {
        this.selectedPhotoIndex--
      } else if (e.key === 'ArrowRight' && this.selectedPhotoIndex < this.photos.length - 1) {
        this.selectedPhotoIndex++
      } else if (e.key === 'Escape') {
        this.closePhotoModal()
      }
    }
  },

  beforeUnmount() {
    // Возвращаем скролл при выходе со страницы
    document.body.style.overflow = ''
    window.removeEventListener('keydown', this.handleKeydown)
  }
}
</script>
