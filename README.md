# 🦊 FoxTaffy.gay

> **Персональный веб-сайт Fox Taffy — молодого лиса из фурри-сообщества**

[![Vue.js](https://img.shields.io/badge/Vue.js-3.x-4FC08D?style=for-the-badge&logo=vue.js&logoColor=white)](https://vuejs.org/)
[![Vite](https://img.shields.io/badge/Vite-6.x-646CFF?style=for-the-badge&logo=vite&logoColor=white)](https://vitejs.dev/)
[![JavaScript](https://img.shields.io/badge/JavaScript-ES6+-F7DF1E?style=for-the-badge&logo=javascript&logoColor=black)](https://developer.mozilla.org/en-US/docs/Web/JavaScript)
[![CSS3](https://img.shields.io/badge/CSS3-1572B6?style=for-the-badge&logo=css3&logoColor=white)](https://developer.mozilla.org/en-US/docs/Web/CSS)

## 🌟 О проекте

**FoxTaffy.gay** — это персональный веб-сайт Fox Taffy — лиса ростом 177 см из фурри-сообщества. Сайт представляет собой интерактивное портфолио с информацией о фурсоне, его творчестве, конвентах и артами.

### ✨ Особенности

- 🎨 **Современный дизайн** с тёмной темой и яркими акцентами фурсоны
- 🎭 **Интерактивная галерея** с артами моей фурсоной
- 📱 **Полная адаптивность** для всех устройств
- ⚡ **Плавные анимации** при скролле и взаимодействии
- 🎪 **Секции о мероприятиях** с детальными отзывами
- 🔥 **История эволюции фурсоны** от 2019 до 2025 года

## 🚀 Быстрый старт

Нужны Node.js 20+ и Docker.

```bash
npm ci
npm run dev      # http://localhost:5000, API проксируется на локальные контейнеры
npm run lint
npm test
(cd api && npm ci && npm test)
npm run build    # пишет в dist/, который на сервере отдаёт nginx: сборка = выкладка
```

## 🏗️ Архитектура проекта

```
├── api/            # upload-api: session, adminDb, uploads, seo; index.js собирает их вместе
├── config/         # мета-теги постоянных страниц и их сборка
├── db/init/        # роли и схема PostgreSQL (пустая база)
├── db/migrations/  # повторяемые изменения, deploy.sh прогоняет все
├── nginx/          # боевой конфиг (deploy.sh копирует его в sites-available)
├── scripts/        # backup.sh, перенос старой базы
├── public/         # статические файлы
├── src/
│   ├── api/        # client, events, gallery, media, bloomly
│   ├── components/ # Base/ (главная), felix/, taffy/, story/ (их общий каркас), layout/, admin/, events/, Gallery/, ui/
│   ├── composables/
│   ├── config/     # иконки и навигация
│   ├── data/       # тексты страниц /taffy и /felix
│   ├── utils/
│   ├── styles/     # общие стили по разделам; порядок задаёт styles/index.css
│   └── style.css   # токены и базовый слой
└── tests/
```

Значки FontAwesome регистрируются в `src/config/icons.js`. Библиотека заменяет `<i>` на `<svg>`,
поэтому `v-if`, `:class` и `:key` вешаются на обёртку, а не на сам `<i>`.

## 🎨 Дизайн-система

### Цветовая палитра

| Цвет | Hex | Применение |
|------|-----|------------|
| ![#1a1a1a](https://via.placeholder.com/15/1a1a1a/000000?text=+) | `#1a1a1a` | Основной фон |
| ![#ff7b25](https://via.placeholder.com/15/ff7b25/000000?text=+) | `#ff7b25` | Акцент оранжевый |
| ![#4caf50](https://via.placeholder.com/15/4caf50/000000?text=+) | `#4caf50` | Акцент зелёный |
| ![#f2f2f2](https://via.placeholder.com/15/f2f2f2/000000?text=+) | `#f2f2f2` | Основной текст |
| ![#a0a0a0](https://via.placeholder.com/15/a0a0a0/000000?text=+) | `#a0a0a0` | Приглушенный текст |
| ![#222222](https://via.placeholder.com/15/222222/000000?text=+) | `#222222` | Фон карточек |

### Типографика

- **Основной шрифт**: [Nunito](https://fonts.google.com/specimen/Nunito), лежит на самом сайте (пакеты `@fontsource`, подключаются в `src/main.js`)
- **Размеры**: 400, 600, 700, 800
- **Начертания**: Regular, Semi-Bold, Bold, Extra-Bold

## 🧩 Технологии

### Основной стек

- **[Vue.js 3](https://vuejs.org/)** — прогрессивный JavaScript фреймворк
- **[Vue Router](https://router.vuejs.org/)** — официальный роутер для Vue.js
- **[Vite](https://vitejs.dev/)** — быстрый инструмент сборки
- **[FontAwesome](https://fontawesome.com/)** — библиотека иконок

### Дополнительные библиотеки

- **CSS Animations** — плавные анимации при скролле
- **Intersection Observer API** — для анимаций при появлении элементов
- **LocalStorage** — настройка NSFW и позиция чтения

### Хостинг медиа

- **Файлы** — на диске сервера в `storage/`, nginx отдаёт их как `/media/`
- Все изображения и видео оптимизированы для веба

## 🗄️ Бэкенд и база данных

| Часть | Где | Что делает |
|-------|-----|------------|
| PostgreSQL 16 | контейнер `db`, схема `db/init/` | все данные |
| PostgREST | `/rest/v1/` | публичное чтение (роль `anon`); мероприятия — через `cons_public` без неопубликованных обзоров |
| upload-api (`api/`) | `/upload/`, `/events/<slug>`, `/sitemap.xml` | вход в админку, запись в БД (роль `app_admin`), загрузка файлов, превью мероприятий. Работает под uid 1000 |
| nginx | `/media/` | раздаёт `storage/` |

Запуск: `bash deploy.sh` (переменные — в `.env`, образец — `.env.example`). Перед выкладкой он прогоняет линтер и тесты.

Бэкап базы и файлов: `scripts/backup.sh` → `backups/`.

Восстановление из свежего бэкапа:

```bash
docker compose exec -T db sh -c 'pg_restore --clean --if-exists -U "$POSTGRES_USER" -d "$POSTGRES_DB"' < backups/db-ДАТА.dump
tar -xzf backups/storage-ДАТА.tar.gz
```

Перенос данных из дампа старой базы (разово, в пустую базу):

```bash
python3 scripts/restore-backup.py ДАМП.gz АРХИВ.zip --storage storage --sql backups/import.sql
docker compose up -d db
docker compose exec -T db sh -c 'psql -v ON_ERROR_STOP=1 -q -U "$POSTGRES_USER" -d "$POSTGRES_DB"' < backups/import.sql
```

## 📱 Основные страницы

### 🏠 Главная страница (`/`)
- Основная информация
- Референс персонажа с детальным описанием
- Краткая информация о Fox Taffy
- Информация о фурсьюте от мастерской FireFly
- Секция о Felix
- Список посещённых мероприятий
- Мои сообщества и проекты

### 🎭 История персонажа (`/taffy`)
- Подробная эволюция дизайна с 2019 по 2025 год
- Философия создания персонажа
- Значение каждого элемента дизайна
- Временная шкала с иллюстрациями

### 🖼️ Галерея (`/gallery`)
- Все заказанные арты с моим персонажем
- Теги, художники, дата
- Интерактивная сетка артов
- Различные режимы отображения
- Модальные окна для просмотра

### 🎪 Коны (`/events/*`)
- **FurMarket** — обзор маркета фурри-товаров
- **Any Furry Fest V** — отчёт с крупнейшего фурри-фестиваля
- **Foxwood: Back to 2000s** — ретро-мероприятие в лесной тематике
- **Другое** — Остальные коны на которых был Тэффи

## 🤝 Участие в проекте

Если у вас есть предложения по улучшению сайта или вы нашли баг:

1. Создайте Issue с описанием проблемы
2. Для фикса — сделайте Fork и создайте Pull Request
3. Убедитесь, что код соответствует стилю проекта

## 📄 Лицензия

Этот проект является персональным портфолио. Код открыт для изучения, но контент защищён авторским правом.

## 📞 Контакты

- **Telegram**: [@foxtaffy](https://t.me/foxtaffy)
- **ВКонтакте**: [Fox Taffy](https://vk.com/foxtaffy)

---

<div align="center">

**Сделано с ❤️ и ☕ Fox Taffy**

[![Открыть сайт](https://img.shields.io/badge/🌐_Открыть_сайт-FoxTaffy.gay-ff7b25?style=for-the-badge)](https://foxtaffy.gay)

</div>