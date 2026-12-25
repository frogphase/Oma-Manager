<script setup>
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { areas } from './apps.js'

const route = useRoute()
const area = computed(() => areas[route.meta.area])
</script>

<template>
  <header v-if="area" class="topbar">
    <h1 v-if="route.name === area.route">{{ area.heading }}</h1>
    <RouterLink v-else :to="{ name: area.route }" class="big-button back">{{ area.back }}</RouterLink>
  </header>
  <main>
    <RouterView />
  </main>
</template>
