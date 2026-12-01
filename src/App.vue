<template>
  <div id="app">
    <AppNavbar v-if="!$route.meta.admin" />

    <!-- Основной контент -->
    <main class="main-content">
      <router-view />
    </main>
    <CommandPalette />
  </div>
</template>

<script setup>
import AppNavbar from '@/components/layout/AppNavbar.vue'
import CommandPalette from '@/components/ui/CommandPalette.vue'
</script>
