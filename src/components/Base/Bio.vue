<template>
  <div class="section bio-section" id="bio">
    <h2 class="section-title">О себе</h2>
    <!-- Навигация -->
    <div class="bio-tabs">
      <div 
        v-for="(tab, index) in tabs" 
        :key="index"
        class="tab-item"
        :class="{ 'active': activeTab === index }"
        @click="setActiveTab(index)"
      >
        <div class="tab-icon">
          <i :class="tab.icon"></i>
        </div>
        <span class="tab-text">{{ tab.name }}</span>
      </div>
    </div>
    
    <!-- Контент -->
    <div class="bio-container">
      <transition name="fade" mode="out-in">
        <div class="bio-content" :key="activeTab">
          <div class="content-header">
            <h3>{{ tabs[activeTab].name }}</h3>
            <div class="accent-line"></div>
          </div>
          
          <div class="content-body">
            <p>{{ tabs[activeTab].description }}</p>
            <p v-if="tabs[activeTab].extraDescription">{{ tabs[activeTab].extraDescription }}</p>
          </div>
          
          <!-- Единый формат профильных карточек -->
          <div class="profile-cards">
            <a
              v-for="card in profileCards"
              :key="card.link"
              :href="card.link"
              target="_blank"
              rel="noopener noreferrer"
              class="profile-card"
              :class="card.type"
            >
              <div class="profile-logo">
                <i :class="card.icon"></i>
              </div>

              <div class="profile-info">
                <h4 class="profile-title">{{ card.title }}</h4>
                <div class="profile-subtitle">{{ card.subtitle }}</div>

                <div class="profile-stats">
                  <div v-for="stat in card.stats" :key="stat.value" class="profile-stat">
                    <i :class="stat.icon"></i>
                    <span>{{ stat.value }}</span>
                  </div>
                </div>

                <div v-if="card.tags?.length" class="profile-tags">
                  <span v-for="tag in card.tags" :key="tag" class="profile-tag">{{ tag }}</span>
                </div>
              </div>
            </a>
          </div>

          <NowPlaying v-if="tabs[activeTab].profileCard.type === 'spotify'" />
        </div>
      </transition>
    </div>
    
    <!-- Статистика -->
    <div class="bio-stats">
      <div 
        v-for="(stat, statIndex) in stats" 
        :key="statIndex"
        class="stat-item"
      >
        <div class="stat-icon">
          <i :class="stat.icon"></i>
        </div>
        <div class="stat-data">
          <h4>{{ counters[statIndex] ?? stat.value }}</h4>
          <span>{{ stat.label }}</span>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
import NowPlaying from '@/components/ui/NowPlaying.vue'

export default {
  name: 'BioSection',
  components: { NowPlaying },
  data() {
    return {
      activeTab: 0, // По умолчанию открыта первая вкладка
      counters: [],
      tabs: [
        {
          name: 'Род занятий',
          icon: 'fas fa-laptop',
          description: 'Разработчик и UX/UI дизайнер. Я создал социальную сеть Bloomly — платформу для творческих сообществ, где объединены контент, сообщества, события и цифровой маркетплейс. Люблю творческие и инновационные проекты.',
          profileCard: {
            type: 'github',
            title: 'FoxTaffy',
            subtitle: 'Web-разработчик',
            icon: 'fab fa-github',
            link: 'https://github.com/FoxTaffy',
            stats: [
              { icon: 'fas fa-code-branch', value: 'Репозитории: 3' },
              { icon: 'fas fa-users', value: 'Подписчики: 1' }
            ],
            tags: ['JavaScript', 'Vue.js', 'HTML/CSS', 'Node.js']
          }
        },
        {
          name: 'Игры',
          icon: 'fas fa-gamepad',
          description: 'Большой фанат CS2 и Call of Duty — часто провожу время, совершенствуя свои навыки в этих играх. Для расслабления выбираю Marvel Rivals и Cities Skylines II, где могу проявить свою креативность.',
          extraDescription: 'Коллекционирую игры с фурри-тематикой и поддерживаю инди-разработчиков, создающих контент для фурри-сообщества.',
          profileCard: {
            type: 'steam',
            title: 'Fox Taffy',
            subtitle: 'Основной аккаунт',
            icon: 'fab fa-steam',
            link: 'https://steamcommunity.com/id/FoxTaffy/',
            stats: [
              { icon: 'fas fa-chart-line', value: 'Уровень: 43' },
              { icon: 'fas fa-gamepad', value: 'Игр: 100+' },
              { icon: 'fas fa-users', value: 'Друзей: 100+' }
            ],
            tags: ['Counter-Strike 2', 'Project Zomboid', 'Sons Of The Forest']
          },
          secondProfileCard: {
            type: 'steam',
            title: 'Boykisser',
            subtitle: 'Альтернативный аккаунт',
            icon: 'fab fa-steam',
            link: 'https://steamcommunity.com/profiles/76561199555842792',
            stats: [
              { icon: 'fas fa-chart-line', value: 'Уровень: 22' },
              { icon: 'fas fa-gamepad', value: 'Игр: 10+' },
              { icon: 'fas fa-users', value: 'Друзей: 30' }
            ],
            tags: ['The Last Of Us Part 2', 'Marvel Rivals', 'Cities: Skylines II']
          }
        },
        {
          name: 'Музыка',
          icon: 'fas fa-music',
          description: 'Слушаю поп-музыку и lo-fi. Из любимых исполнителей: Полматери, Grillyazh и Nirvana.',
          profileCard: {
            type: 'spotify',
            title: 'Fox Taffy',
            subtitle: 'Spotify',
            icon: 'fab fa-spotify',
            link: 'https://open.spotify.com/user/31bvnwlgivlsjrfhpvcjw4jvmy4a',
            stats: [
              { icon: 'fas fa-headphones-alt', value: 'Открыть профиль и плейлисты' }
            ],
            tags: ['Полматери', 'Grillyazh', 'Nirvana', 'Lo-fi', 'Поп']
          }
        },
        {
          name: 'Кухня',
          icon: 'fas fa-utensils',
          description: 'Люблю готовить кондитерские изделия, сладости, пряности, торты, десерты. Сладкоежка — не могу устоять перед хорошим гоголь-моголем.',
          profileCard: {
            type: 'notion',
            title: 'Книга рецептов',
            subtitle: 'Моя коллекция в Notion',
            icon: 'fas fa-book-open',
            link: 'https://www.notion.so/1336ff3d2c158022bb94d6af4e5f9634?v=1336ff3d2c1581538b9a000c3f72913f&pvs=4',
            linkText: 'Открыть книгу рецептов',
            stats: [
              { icon: 'fas fa-birthday-cake', value: 'Десертов: 34' },
              { icon: 'fas fa-cookie', value: 'Выпечки: 21' },
              { icon: 'fas fa-pepper-hot', value: 'Основных блюд: 15' }
            ],
            tags: ['Торты', 'Печенье', 'Гоголь-моголь', 'Десерты']
          }
        },
        {
          name: 'Интересы',
          icon: 'fas fa-palette',
          description: 'Увлекаюсь рисованием фурри в свободное время. Занимаюсь фурсьютингом, путешествую и гуляю. Люблю играть в игры.',
          profileCard: {
            type: 'furaffinity',
            title: 'Fox Taffy',
            subtitle: 'FurAffinity',
            icon: 'fas fa-paw',
            link: 'https://www.furaffinity.net/user/foxtaffy/',
            linkText: 'Смотреть галерею',
            stats: [
              { icon: 'fas fa-image', value: 'Работ: 120+' },
              { icon: 'fas fa-heart', value: 'Подписчиков: 100+' },
              { icon: 'fas fa-star', value: 'Избранное: 420' }
            ],
            tags: ['Фурри-арт', 'Цифровая графика', 'Рисунки', 'Персонажи']
          }
        }
      ],
      stats: [
        {
          icon: 'fas fa-calendar',
          value: '5',
          label: 'Лет в сообществе'
        },
        {
          icon: 'fas fa-users',
          value: '150',
          label: 'Друзей и знакомых'
        },
        {
          icon: 'fas fa-images',
          value: '100',
          label: 'Работ в портфолио'
        },
        {
          icon: 'fas fa-code',
          value: '15',
          label: 'Проектов разработано'
        }
      ]
    }
  },
  computed: {
    profileCards() {
      const tab = this.tabs[this.activeTab]
      return [tab.profileCard, tab.secondProfileCard].filter(Boolean)
    }
  },
  methods: {
    setActiveTab(index) {
      this.activeTab = index
    },
    // Числа «набегают» от нуля, когда блок статистики показался на экране
    animateCounters() {
      const STEPS = 50
      let step = 0
      this.counterTimer = setInterval(() => {
        step++
        this.counters = this.stats.map(({ value }) => {
          const target = parseInt(value, 10)
          return step >= STEPS ? value : Math.min(target, Math.ceil(target / STEPS) * step)
        })
        if (step >= STEPS) clearInterval(this.counterTimer)
      }, 40)
    }
  },
  mounted() {
    const stats = this.$el.querySelector('.bio-stats')
    if (!stats) return
    this.observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return
      this.observer.disconnect()
      this.animateCounters()
    }, { threshold: 0.2 })
    this.observer.observe(stats)
  },
  beforeUnmount() {
    this.observer?.disconnect()
    clearInterval(this.counterTimer)
  }
}
</script>