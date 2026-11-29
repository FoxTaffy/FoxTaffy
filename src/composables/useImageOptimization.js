/**
 * Ленивая загрузка изображений через IntersectionObserver
 */

import { ref, onMounted, onBeforeUnmount } from 'vue'

export function useImageOptimization() {
  /**
   * Hook для ленивой загрузки изображения с IntersectionObserver
   */
  const useLazyImage = (imageRef) => {
    const isLoaded = ref(false)
    const isInView = ref(false)
    let observer = null

    onMounted(() => {
      if (!imageRef.value) return

      observer = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              isInView.value = true
              // Останавливаем наблюдение после первого появления
              observer?.unobserve(entry.target)
            }
          })
        },
        {
          rootMargin: '400px', // Загружаем за 400px до видимости (вместо 50px)
          threshold: 0.01
        }
      )

      observer.observe(imageRef.value)
    })

    onBeforeUnmount(() => {
      if (observer && imageRef.value) {
        observer.unobserve(imageRef.value)
      }
    })

    const handleImageLoad = () => {
      isLoaded.value = true
    }

    return {
      isLoaded,
      isInView,
      handleImageLoad
    }
  }

  return { useLazyImage }
}
