<template>
  <!-- Рекламный блок стартапа в его фирменных цветах (бренд-гайд Bloomly) -->
  <section class="bloomly" id="bloomly" aria-labelledby="bloomly-title">
    <h2 id="bloomly-title" class="sr-only">Bloomly — мой стартап</h2>

    <div class="cover">
      <img :src="banner" alt="Bloomly: лис с телефоном на фоне фестиваля" loading="lazy" decoding="async">
    </div>

    <div class="intro">
      <p class="badge"><img :src="logo" alt="">Мой стартап</p>
      <p class="headline">Твоё творчество. <span>Твои люди.</span></p>
      <p class="lead">
        Bloomly — социальная сеть для творческих сообществ: арт, фурри, косплей, музыка,
        хендмейд и фестивали. Я проектирую и пишу платформу, где авторы показывают работы,
        находят единомышленников и продают свои труды.
      </p>
      <div class="actions">
        <a class="cta is-main" href="https://bloomly.fun/" target="_blank" rel="noopener noreferrer">
          <i class="fas fa-rocket"></i><span>Открыть Bloomly</span>
        </a>
        <a class="cta" href="https://t.me/Bloomly_news" target="_blank" rel="noopener noreferrer">
          <i class="fab fa-telegram-plane"></i><span>Новости</span>
        </a>
      </div>
      <ul class="topics">
        <li v-for="topic in topics" :key="topic.name"><i :class="topic.icon"></i>{{ topic.name }}</li>
      </ul>
    </div>

    <a class="screens" href="https://bloomly.fun/events" target="_blank" rel="noopener noreferrer" aria-label="Открыть афишу событий в Bloomly">
      <span class="browser">
        <span class="browser-bar"><i></i><i></i><i></i><em>bloomly.fun</em></span>
        <img :src="desktop" alt="Афиша событий Bloomly в браузере" loading="lazy" decoding="async">
      </span>
      <span class="phone"><img :src="phone" alt="Афиша событий Bloomly на телефоне" loading="lazy" decoding="async"></span>
    </a>

    <ul class="features">
      <li v-for="feature in features" :key="feature.title" :style="{ '--tone': feature.tone }">
        <span class="feature-icon"><i :class="feature.icon"></i></span>
        <h3>{{ feature.title }}</h3>
        <p>{{ feature.text }}</p>
      </li>
    </ul>

    <p class="roles">Моя роль: <b>разработка</b> от MVP до релизов и <b>UX/UI-дизайн</b> интерфейса и бренда.</p>
  </section>
</template>

<script setup>
import banner from '@/assets/bloomly/banner.webp'
import desktop from '@/assets/bloomly/desktop.webp'
import logo from '@/assets/bloomly/logo.webp'
import phone from '@/assets/bloomly/phone.webp'

const topics = [
  { name: 'Арт', icon: 'fas fa-palette' },
  { name: 'Фурри', icon: 'fas fa-paw' },
  { name: 'Косплей', icon: 'fas fa-mask' },
  { name: 'Музыка', icon: 'fas fa-music' },
  { name: 'Хендмейд', icon: 'fas fa-gem' },
  { name: 'Фестивали', icon: 'fas fa-glass-cheers' }
]
const features = [
  { icon: 'fas fa-images', tone: '#a1b4ff', title: 'Работы', text: 'Арты, фото, видео, музыка и тексты в одной ленте.' },
  { icon: 'fas fa-users', tone: '#f7a9e2', title: 'Сообщества', text: 'Группы по интересам, комментарии и личные сообщения.' },
  { icon: 'fas fa-store', tone: '#ffc01f', title: 'Dealers’ Den', text: 'Ярмарка авторов: продажи, аукционы и очередь заказов.' },
  { icon: 'fas fa-calendar-alt', tone: '#66c770', title: 'События', text: 'Фестивали и встречи сообщества.' }
]
</script>

<style scoped>
.bloomly {
  --b-bg: #16192f;
  --b-card: #1f223c;
  --b-line: #2a2d45;
  --b-accent: #4c67cf;
  --b-soft: #a1b4ff;
  --b-lilac: #cdb3f5;
  position: relative;
  margin-bottom: 3rem;
  overflow: hidden;
  scroll-margin-top: 5rem;
  background: radial-gradient(40rem 30rem at 100% 45%, rgb(205 179 245 / 0.14), transparent 65%), radial-gradient(36rem 30rem at 0% 75%, rgb(76 103 207 / 0.28), transparent 65%), var(--b-bg);
  border: 1px solid var(--b-line);
  border-radius: 28px;
  box-shadow: 0 40px 90px rgb(0 0 0 / 0.45), 0 0 80px rgb(76 103 207 / 0.18);
  color: #f9fafd;
}

.cover { position: relative; aspect-ratio: 2.1; }
.cover img { width: 100%; height: 100%; object-fit: cover; object-position: center 24%; }
.cover::after {
  content: '';
  position: absolute;
  inset: 0;
  background: linear-gradient(transparent 55%, var(--b-bg));
}

.intro { position: relative; margin-top: -2.5rem; padding: 0 clamp(1.25rem, 4vw, 2.5rem); text-align: center; }

.badge {
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
  margin: 0 0 1rem;
  padding: 0.35rem 1rem 0.35rem 0.5rem;
  background: var(--b-card);
  border: 1px solid var(--b-line);
  border-radius: var(--radius-pill);
  color: var(--b-lilac);
  font-weight: 700;
  font-size: 0.85rem;
}
.badge img { width: 1.6rem; height: 1.6rem; }

.headline { margin: 0; font-size: clamp(2rem, 5.5vw, 3.4rem); font-weight: 800; line-height: 1.05; letter-spacing: -0.03em; text-wrap: balance; }
.headline span {
  background: linear-gradient(95deg, var(--b-soft), var(--b-lilac) 50%, #f7a9e2);
  -webkit-background-clip: text;
  background-clip: text;
  color: transparent;
}
.lead { max-width: 36rem; margin: 1rem auto 0; color: #c3c7e0; font-size: 1.05rem; }

.actions { display: flex; flex-wrap: wrap; justify-content: center; gap: 0.75rem; margin-top: 1.5rem; }
.cta {
  display: inline-flex;
  align-items: center;
  gap: 0.6rem;
  padding: 0.85rem 1.6rem;
  border: 1px solid var(--b-accent);
  border-radius: 14px;
  color: #f9fafd;
  font-weight: 700;
  text-decoration: none;
  transition: transform 0.25s var(--ease-out), box-shadow 0.25s, background 0.25s;
}
.cta:hover { transform: translateY(-2px); background: rgb(76 103 207 / 0.2); }
.cta.is-main { background: var(--b-accent); box-shadow: 0 10px 30px rgb(76 103 207 / 0.5); }
.cta.is-main:hover { background: #5a77e6; box-shadow: 0 14px 38px rgb(76 103 207 / 0.7); }

.topics { display: flex; flex-wrap: wrap; justify-content: center; gap: 0.4rem; margin: 1.5rem 0 0; padding: 0; list-style: none; }
.topics li { display: inline-flex; align-items: center; gap: 0.45rem; padding: 0.3rem 0.85rem; background: rgb(161 180 255 / 0.1); border-radius: var(--radius-pill); color: #d5ddff; font-size: 0.85rem; }

.screens { text-decoration: none; position: relative; display: block; margin: 2.5rem clamp(1rem, 4vw, 2.5rem) 0; padding: 0 0 2.5rem; }
.browser { display: block; width: 86%; overflow: hidden; border: 1px solid var(--b-line); border-radius: 14px; background: var(--b-card); box-shadow: 0 30px 60px rgb(0 0 0 / 0.5); transition: transform 0.6s var(--ease-out); }
.browser > img { display: block; width: 100%; }
.browser-bar { display: flex; align-items: center; gap: 0.35rem; padding: 0.5rem 0.75rem; }
.browser-bar i { width: 0.6rem; height: 0.6rem; border-radius: 50%; background: #454a72; }
.browser-bar em { margin: 0 auto; color: #8f94b8; font-size: 0.75rem; font-style: normal; }
.phone {
  position: absolute;
  right: 0;
  bottom: 0;
  width: 25%;
  padding: 6px;
  background: #0c0e1c;
  border: 1px solid #454a72;
  border-radius: clamp(18px, 3.4vw, 30px);
  box-shadow: 0 30px 60px rgb(0 0 0 / 0.6);
  transform: rotate(4deg);
  transition: transform 0.6s var(--ease-out);
}
.phone img { display: block; width: 100%; border-radius: clamp(13px, 2.8vw, 24px); }
.screens:hover .browser { transform: translateY(-6px); }
.screens:hover .phone { transform: rotate(0deg) translateY(-12px); }

.features { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 0.75rem; margin: 2rem 0 0; padding: 0 clamp(1rem, 4vw, 2.5rem); list-style: none; }
.features li { padding: 1.1rem; background: var(--b-card); border: 1px solid var(--b-line); border-radius: 18px; transition: transform 0.25s var(--ease-out), border-color 0.25s; }
.features li:hover { transform: translateY(-4px); border-color: var(--tone); }
.feature-icon { display: grid; place-items: center; width: 2.5rem; height: 2.5rem; border-radius: 12px; background: color-mix(in srgb, var(--tone) 18%, transparent); color: var(--tone); }
.features h3 { margin: 0.75rem 0 0.25rem; font-size: 1.02rem; }
.features p { margin: 0; color: #a9aecb; font-size: 0.86rem; line-height: 1.5; }

.roles { margin: 0; padding: 1.5rem clamp(1.25rem, 4vw, 2.5rem) 1.75rem; color: #a9aecb; text-align: center; font-size: 0.92rem; }
.roles b { color: #f9fafd; }

@media (max-width: 760px) {
  .features { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .cover { aspect-ratio: 1.5; }
  .cover img { object-position: 38% 24%; }
  .phone { width: 31%; }
}
</style>
