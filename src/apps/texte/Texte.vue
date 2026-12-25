<script setup>
import SearchPage from '../../lookup/SearchPage.vue'
import TextReader from './TextReader.vue'
import { suggest, search, load } from './sources.js'

const source = { suggest, search, load }
const webSearch = (term) => `https://www.google.de/search?${new URLSearchParams({ q: `Text ${term}` })}`
</script>

<template>
  <SearchPage label="Welches Gedicht oder Lied suchst du?" placeholder="zum Beispiel: Die Bürgschaft" :source="source">
    <template #start>
      <p class="tip">Du kannst den Titel, den Dichter oder ein paar Worte aus dem Text eingeben.</p>
    </template>
    <template #reader="{ item, open }">
      <TextReader :key="item.key" :text="item" @open="open" />
    </template>
    <template #after="{ term }">
      <div class="web">
        <p>Nicht dabei? Neuere Lieder, zum Beispiel Schlager, sind geschützt und stehen deshalb nicht hier.</p>
        <a class="big-button" :href="webSearch(term)" target="_blank" rel="noopener">🌐 Im Internet nach „{{ term }}“ suchen</a>
      </div>
    </template>
  </SearchPage>
</template>

<style scoped>
.tip { margin: 1.2rem 0; font-size: 1.3rem; color: var(--muted); }
.web { margin-top: 1.8rem; padding-top: 1rem; border-top: 2px solid var(--border); }
.web p { margin: 0 0 0.7rem; font-size: 1.1rem; color: var(--muted); }
.web .big-button { font-size: 1.15rem; padding: 0.4rem 1.1rem; overflow-wrap: anywhere; }
</style>
