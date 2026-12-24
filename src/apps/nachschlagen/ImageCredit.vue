<script setup>
// Aufklappbare Liste mit Urheber und Lizenz der kleinen Bilder in der Trefferliste
import { ref, onUnmounted } from 'vue'
import { loadCredits, filePage } from './wikipedia.js'

const props = defineProps({ files: { type: Array, required: true } })
const credits = ref(props.files.map((file) => ({ file, page: filePage(file) })))
const controller = new AbortController()

async function load(event) {
  if (!event.target.open || credits.value[0].author) return
  try {
    credits.value = await loadCredits(props.files, controller.signal)
  } catch {
    /* dann bleiben die Links zu den Bildseiten */
  }
}
onUnmounted(() => controller.abort())
</script>

<template>
  <details @toggle="load">
    <summary>Bildnachweise</summary>
    <ul>
      <li v-for="c in credits" :key="c.file">
        <a :href="c.page" target="_blank" rel="noopener">{{ c.file.replace(/_/g, ' ') }}</a>
        <template v-if="c.author">: {{ c.author }}<template v-if="c.license">,
          <a v-if="c.licenseUrl" :href="c.licenseUrl" target="_blank" rel="noopener">{{ c.license }}</a>
          <template v-else>{{ c.license }}</template></template></template>
      </li>
    </ul>
  </details>
</template>

<style scoped>
details { margin-top: 1rem; font-size: 0.85rem; color: var(--muted); }
summary { cursor: pointer; width: fit-content; }
a { color: inherit; }
ul { margin: 0.4rem 0; padding-left: 1.2rem; overflow-wrap: anywhere; }
</style>
