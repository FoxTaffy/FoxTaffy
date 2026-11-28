// Общий переключатель NSFW для галереи и реф-листа.
// Состояние и подписки живут на уровне модуля: watch, созданный внутри setup,
// останавливался вместе с первым компонентом, и выбор переставал сохраняться.
import { ref, watch } from 'vue'

const STORAGE_KEY = 'foxtaffy_reference_nsfw'

const read = () => {
  try { return localStorage.getItem(STORAGE_KEY) === 'true' } catch { return false }
}

const showNsfw = ref(read())

watch(showNsfw, (value) => {
  try { localStorage.setItem(STORAGE_KEY, String(value)) } catch { /* приватный режим */ }
}, { flush: 'sync' })

// Изменения из других вкладок
globalThis.window?.addEventListener('storage', (event) => {
  if (event.key === STORAGE_KEY) showNsfw.value = event.newValue === 'true'
})

const toggle = () => { showNsfw.value = !showNsfw.value }

export function useNsfwToggle() {
  return { showNsfw, toggle }
}
