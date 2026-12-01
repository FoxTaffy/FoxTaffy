import { createRouter, createWebHistory } from 'vue-router'
import { updateMetaTags, SITE_ORIGIN } from './utils/meta'
import pages from '../config/pages.json'

// Заголовки и описания общие со сборкой статичных страниц для ботов
const metaFor = (path) => {
  const { path: _path, ...meta } = pages.find(page => page.path === path)
  return meta
}

const routes = [
  // ===============================================
  // 🏠 ОСНОВНЫЕ СТРАНИЦЫ САЙТА
  // ===============================================
  {
    path: '/',
    name: 'Home',
    component: () => import('./components/HomeView.vue'),
    meta: metaFor('/')
  },
  {
    path: '/taffy',
    name: 'Taffy',
    component: () => import('./components/Taffy.vue'),
    meta: metaFor('/taffy')
  },
  {
    path: '/gallery',
    name: 'Gallery',
    component: () => import('./components/Gallery/Gallery.vue'),
    meta: metaFor('/gallery')
  },
  {
    path: '/felix',
    name: 'Felix',
    component: () => import('./components/Felix.vue'),
    meta: metaFor('/felix')
  },

  // ===============================================
  // ⚙️ АДМИН-ПАНЕЛИ
  // ===============================================
  {
    path: '/admin',
    name: 'Admin',
    component: () => import('./components/AdminPanel.vue'),
    meta: { ...metaFor('/admin'), admin: true }
  },

  // ===============================================
  // 🎪 СИСТЕМА МЕРОПРИЯТИЙ - ИСПРАВЛЕННАЯ
  // ===============================================
  
  // Главная страница всех мероприятий
  {
    path: '/events',
    name: 'Events',
    component: () => import('./components/events/main.vue'),
    meta: { ...metaFor('/events'), showcase: true }
  },

  // Админ-панель мероприятий
  {
    path: '/events/admin',
    name: 'EventsAdmin',
    component: () => import('./components/events/admin.vue'),
    meta: { ...metaFor('/events/admin'), admin: true }
  },

  // ===============================================
  // 🎪 ЕДИНЫЙ ДИНАМИЧЕСКИЙ МАРШРУТ ДЛЯ ВСЕХ МЕРОПРИЯТИЙ
  // Все мероприятия теперь используют EventDetailPage.vue
  // ===============================================

  {
    path: '/events/:slug([a-zA-Z0-9-]+)',
    name: 'EventDetail',
    component: () => import('./components/events/EventDetailPage.vue'),
    meta: {
      showcase: true,
      title: 'Мероприятие | FoxTaffy.gay',
      description: 'Подробная информация о мероприятии'
    }
  },

  // ===============================================
  // 📄 СЛУЖЕБНЫЕ СТРАНИЦЫ
  // ===============================================
  
  // 404 - ДОЛЖЕН БЫТЬ ПРЕДПОСЛЕДНИМ
  {
    path: '/404',
    name: 'NotFound',
    component: () => import('./components/Error404.vue'),
    meta: metaFor('/404')
  },

  // Перенаправление всех остальных маршрутов на 404 - ДОЛЖЕН БЫТЬ ПОСЛЕДНИМ
  {
    path: '/:pathMatch(.*)*',
    redirect: '/404'
  }
]

const router = createRouter({
  history: createWebHistory(),
  routes,
  scrollBehavior(to, _from, savedPosition) {
    if (savedPosition) return savedPosition
    if (to.hash) return { el: to.hash, behavior: 'smooth', top: 80 } // отступ под фиксированную шапку
    // Тот же путь, другой query: фильтр или вкладка, позицию не трогаем
    if (to.path === _from.path) return false
    return { top: 0, behavior: 'smooth' }
  }
})

router.afterEach((to, from, failure) => {
  // Переход удался — следующая выкладка снова сможет перезагрузить вкладку
  if (!failure) { try { sessionStorage.removeItem('chunk-reload') } catch { /* недоступен */ } }
  // Смена только query (фильтры) не должна сбрасывать мета-теги, выставленные страницей
  if (to.path === from.path && from.matched.length) return
  document.documentElement.classList.toggle('is-events', !!to.meta.showcase)
  updateMetaTags({
    title: to.meta.title,
    description: to.meta.description,
    // страница могла подставить свою картинку: возвращаем общую
    image: `${SITE_ORIGIN}/Avatar.jpg`,
    url: `${SITE_ORIGIN}${to.path}`,
    noindex: to.meta.noindex
  })
})

router.onError((error, to) => {
  console.error('Ошибка роутера:', error)
  // Устаревший чанк после деплоя — самое частое: перезагрузка подтянет свежие хэши.
  if (/Failed to fetch dynamically imported module|Importing a module script failed|Unable to preload CSS/.test(error?.message)) {
    // Одна попытка на вкладку: если чанк недоступен постоянно, не уходим в цикл перезагрузок.
    try {
      if (sessionStorage.getItem('chunk-reload')) return
      sessionStorage.setItem('chunk-reload', '1')
    } catch { /* sessionStorage недоступен — просто перезагружаем */ }
    // Открываем цель перехода: reload() оставил бы человека на прежней странице
    window.location.assign(to.fullPath)
  }
})

export default router
