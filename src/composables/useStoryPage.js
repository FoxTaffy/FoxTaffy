// Общее поведение страниц-историй (/felix, /taffy): появление блоков, прокрутка, слежение за главами
import { nextTick, onBeforeUnmount, onMounted, ref } from 'vue'

const reduceMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches
export const motionBehavior = () => (reduceMotion() ? 'auto' : 'smooth')
export const prefersReducedMotion = reduceMotion

export const scrollToId = (id, block = 'start') =>
  document.getElementById(id)?.scrollIntoView({ behavior: motionBehavior(), block })

/** root — корневой элемент страницы; блоки .reveal внутри него проявляются при прокрутке. */
export function useReveal(root) {
  const ready = ref(false)
  let observer = null

  // Повторный вызов нужен после загрузки данных: появились новые блоки
  async function observeReveals() {
    await nextTick()
    root.value?.querySelectorAll('.reveal:not(.in)').forEach(el => observer?.observe(el))
  }

  onMounted(() => {
    observer = new IntersectionObserver(
      entries => entries.forEach(entry => {
        if (!entry.isIntersecting) return
        entry.target.classList.add('in')
        observer.unobserve(entry.target)
      }),
      { threshold: 0.12, rootMargin: '0px 0px -8% 0px' }
    )
    observeReveals()
    requestAnimationFrame(() => (ready.value = true))
  })
  onBeforeUnmount(() => observer?.disconnect())

  return { ready, observeReveals }
}

/**
 * Главы таймлайна: активна последняя, чей верх выше линии (доля высоты окна).
 * Возвращает массив элементов (заполняется из :ref) и номер активной главы.
 */
export function useChapters(line, onScroll) {
  const elements = []
  const active = ref(0)

  function update() {
    const middle = window.innerHeight * line
    let index = 0
    elements.forEach((el, i) => {
      if (el && el.getBoundingClientRect().top <= middle) index = i
    })
    const changed = index !== active.value
    active.value = index
    onScroll?.({ index, changed, middle, elements })
  }

  const goTo = (i) => elements[i]?.scrollIntoView({ behavior: motionBehavior(), block: 'center' })

  onMounted(() => {
    window.addEventListener('scroll', update, { passive: true })
    update()
  })
  onBeforeUnmount(() => window.removeEventListener('scroll', update))

  return { elements, active, goTo }
}
