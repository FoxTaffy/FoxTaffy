<template>
  <article
    class="event-tile"
    :class="{ 'is-upcoming': upcoming, 'is-clickable': !locked }"
    :tabindex="locked ? -1 : 0"
    :aria-disabled="locked || undefined"
    @click="$emit('open', event)"
    @keydown.enter.self="$emit('open', event)"
  >
    <div class="tile">
      <div v-if="image && !imageFailed" class="poster">
        <img :src="image" alt="" loading="lazy">
        <img :src="image" :alt="event.name" loading="lazy" @error="imageFailed = true">
      </div>
      <div v-else class="poster-empty" aria-hidden="true">{{ event.name }}</div>

      <span v-if="rating" class="corner-tr status-pill is-gold">
        <span><i class="fas fa-star"></i></span>{{ rating.toFixed(1) }}
      </span>

      <div v-if="attendance.length" class="corner-bl">
        <span v-for="key in attendance" :key="key" class="status-pill" :class="'is-' + ATTENDANCE[key].tone">
          <i :class="ATTENDANCE[key].icon"></i>{{ ATTENDANCE[key].label }}
        </span>
      </div>
    </div>

    <div class="event-info">
      <p class="event-when">{{ eventDates(event) }}</p>
      <h3>{{ event.name }}</h3>
      <p>
        {{ event.city || event.location || 'Место уточняется' }}<template v-if="event.attendees_count"> · {{ event.attendees_count }}+ гостей</template>
      </p>
      <div v-if="upcoming" class="row">
        <progress class="meter" :value="countdownProgress(event)" max="100"></progress>
        <p>{{ countdownLabel(event) }}</p>
      </div>
    </div>

    <div v-if="!upcoming" class="event-foot">
      <div v-if="event.photoPreviews?.length" class="thumb-row">
        <button
          v-for="(photo, index) in event.photoPreviews.slice(0, 4)"
          :key="photo.id"
          type="button"
          class="thumb"
          :aria-label="`Открыть фото ${index + 1}`"
          @click.stop="$emit('photos', event, index)"
        >
          <img :src="photo.thumbnail_url || photo.image_url" alt="" loading="lazy">
        </button>
      </div>
      <span v-else-if="event.photos_count">{{ photosLabel(event.photos_count) }}</span>
      <span v-if="event.photos_count > 4 && event.photoPreviews?.length">+{{ event.photos_count - 4 }}</span>
      <span v-if="locked">Обзор готовится</span>
      <span v-else-if="isAdmin">Изменить</span>
    </div>

    <slot name="actions" />
  </article>
</template>

<script setup>
import { computed, ref } from 'vue'
import {
  ATTENDANCE, countdownLabel, countdownProgress, eventDates, eventImage,
  isReviewMissing, isUpcoming, overallRating, parseAttendance, photosLabel
} from '@/utils/eventUtils.js'

const props = defineProps({
  event: { type: Object, required: true },
  isAdmin: { type: Boolean, default: false }
})
defineEmits(['open', 'photos'])

const imageFailed = ref(false)
const upcoming = computed(() => isUpcoming(props.event))
const locked = computed(() => isReviewMissing(props.event) && !props.isAdmin)
const image = computed(() => eventImage(props.event))
const rating = computed(() => (upcoming.value ? 0 : overallRating(props.event)))
const attendance = computed(() => parseAttendance(props.event.attendance_status))
</script>
