<script setup>
import { useRoute } from 'vue-router'
const route = useRoute()
</script>

<template>
  <header class="topbar">
    <RouterLink v-if="route.name !== 'home'" to="/" class="big-button back">
      ← Zurück zur Übersicht
    </RouterLink>
    <h1 v-else>🌻 Omas Ecke</h1>
  </header>
  <main>
    <RouterView />
  </main>
</template>
