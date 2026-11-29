import { computed, onMounted, ref } from 'vue'
import { furryApi } from '@/api'
import { pluralize } from '@/utils/format'
import { daysUntil, parseAttendance } from '@/utils/eventUtils.js'

// Ближайшее предстоящее мероприятие и человекочитаемый отсчёт до него.
// При ошибке или отсутствии событий nextEvent остаётся null — блок просто не показывается.
export function useNextEvent() {
  const nextEvent = ref(null)

  onMounted(async () => {
    try {
      const events = await furryApi.getEvents({ status: 'upcoming', sort: 'date_asc', limit: 10 })
      nextEvent.value = events.find(event =>
        !parseAttendance(event.attendance_status).some(status => status === 'cancelled' || status === 'missed')) ?? null
    } catch {
      nextEvent.value = null
    }
  })

  const daysLeft = computed(() => (nextEvent.value ? daysUntil(nextEvent.value) : null))

  const countdownLabel = computed(() => {
    const days = daysLeft.value
    if (days === null) return ''
    if (days < 0) return 'Идёт сейчас'
    if (days === 0) return 'Сегодня!'
    if (days === 1) return 'Завтра'
    return `Через ${days} ${pluralize(days, ['день', 'дня', 'дней'])}`
  })

  return { nextEvent, daysLeft, countdownLabel }
}
