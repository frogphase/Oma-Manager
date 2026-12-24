<script setup>
import { apps } from '../apps.js'

const visibleApps = apps.filter((app) => !app.hidden)
</script>

<template>
  <p class="welcome">Schön, dass du da bist! Was möchtest du machen?</p>
  <div class="app-grid">
    <RouterLink v-for="app in visibleApps" :key="app.id" :to="`/${app.id}`" class="app-tile">
      <span class="app-icon" aria-hidden="true">{{ app.icon }}</span>
      <span class="app-title">{{ app.title }}</span>
      <span class="app-desc">{{ app.description }}</span>
    </RouterLink>
  </div>
</template>

<style scoped>
.welcome {
  font-size: 1.6rem;
  margin: 0 0 2rem;
}
.app-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(260px, 1fr));
  gap: 1.5rem;
}
.app-tile {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.5rem;
  padding: 2rem 1rem;
  background: var(--card);
  border: 3px solid var(--border);
  border-radius: 24px;
  text-decoration: none;
  color: var(--text);
  box-shadow: 0 4px 0 var(--border);
  transition: transform 0.1s;
}
.app-tile:hover,
.app-tile:focus-visible {
  transform: translateY(-3px);
  border-color: var(--accent);
}
.app-icon { font-size: 5rem; line-height: 1; }
.app-title { font-size: 2rem; font-weight: 700; }
.app-desc { font-size: 1.3rem; color: var(--muted); text-align: center; }
</style>
