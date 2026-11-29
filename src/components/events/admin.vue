<template>
  <AdminShell title="Мероприятия" current="events">
    <EventsTab />
  </AdminShell>
</template>

<script setup>
import AdminShell from '@/components/admin/AdminShell.vue'
import EventsTab from '@/components/admin/EventsTab.vue'
</script>
