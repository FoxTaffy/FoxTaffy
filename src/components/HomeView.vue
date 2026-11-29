<template>
  <div>
    <div class="container">
      <!-- Подключаем компоненты -->
      <HeaderSection />
      <GalleryPreviewSection />
      <ReferenceSection />
      <BioSection />
      <BloomlySection />
      <FursuitSection />
      <PartnerSection />
      <EventsSection />
      <CommunitiesSection />

      <div class="footer">
        <p>© {{ currentYear }} Fox Taffy | FoxTaffy.gay v.2.0</p>
        <p>Сделано с <span class="heart">❤</span> для фурри-сообщества</p>
      </div>
    </div>
    <ScrollTop />
  </div>
</template>

<script>
import HeaderSection from './Base/Header.vue'
import GalleryPreviewSection from './Base/GalleryPreview.vue'
import ReferenceSection from './Base/Reference.vue'
import BioSection from './Base/Bio.vue'
import BloomlySection from './Base/Bloomly.vue'
import FursuitSection from './Base/Fursuit.vue'
import PartnerSection from './Base/Felix.vue'
import EventsSection from './Base/Events.vue'
import CommunitiesSection from './Base/Communities.vue'
import ScrollTop from './ui/ScrollTop.vue'

export default {
  name: 'HomeView',
  data() {
    return { currentYear: new Date().getFullYear() }
  },
  components: {
    HeaderSection,
    GalleryPreviewSection,
    ReferenceSection,
    BioSection,
    BloomlySection,
    FursuitSection,
    PartnerSection,
    EventsSection,
    CommunitiesSection,
    ScrollTop
  }
}
</script>