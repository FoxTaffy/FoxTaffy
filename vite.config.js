import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import { fileURLToPath, URL } from 'node:url'
import staticPages from './config/vite-static-pages.js'

export default defineConfig({
  plugins: [vue(), staticPages()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url))
    }
  },
  optimizeDeps: {
    include: [
      'vue',
      'vue-router'
    ]
  },
  // esbuild встроен в Vite — быстрее terser в 20×, без доп. зависимостей.
  // Из prod-бандла убирается только отладочный вывод: ошибки и предупреждения остаются.
  esbuild: {
    drop: ['debugger'],
    pure: ['console.log', 'console.info', 'console.debug']
  },
  build: {
    target: 'esnext',
    minify: 'esbuild',
    reportCompressedSize: false, // не считать gzip при каждом билде (ускоряет ~1-2с)
    rollupOptions: {
      output: {
        manualChunks: {
          vendor: ['vue', 'vue-router'],
          fontawesome: [
            '@fortawesome/fontawesome-svg-core',
            '@fortawesome/vue-fontawesome',
            '@fortawesome/free-solid-svg-icons',
            '@fortawesome/free-regular-svg-icons',
            '@fortawesome/free-brands-svg-icons'
          ]
        }
      }
    }
  },
  server: {
    port: 5000,
    // Доступ из сети включается явно: npm run dev -- --host

    proxy: {
      // PostgREST (local dev)
      '/rest/v1': {
        target: 'http://localhost:3001',
        rewrite: path => path.replace(/^\/rest\/v1/, ''), // как в nginx: префикс снимается
        changeOrigin: true
      },
      // Upload API (local dev)
      '/upload': {
        target: 'http://localhost:3002',
        changeOrigin: true
      },
      // Загруженные файлы (local dev)
      '/media': {
        target: 'http://localhost:3002',
        changeOrigin: true
      }
    }
  },
  preview: {
    port: 4173,
    host: true
  }
})