<script setup>
import { ref, computed, watch } from 'vue'

const props = defineProps({ text: { type: Object, required: true } })
defineEmits(['open'])

const STORAGE_KEY = 'oma-manager.schriftgroesse'
const SIZES = [1.2, 1.45, 1.75, 2.1, 2.5]

function savedSize() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY)
    if (saved !== null && SIZES[saved]) return Number(saved)
  } catch {
    /* Speicher nicht verfügbar */
  }
  return 1
}
const size = ref(savedSize())
watch(size, (value) => {
  try {
    localStorage.setItem(STORAGE_KEY, String(value))
  } catch {
    /* dann gilt die Größe nur für diesen Text */
  }
})

const byline = computed(() => [props.text.author, props.text.published].filter(Boolean).join(', '))
</script>

<template>
  <article>
    <header>
      <div>
        <h1>{{ text.title }}</h1>
        <p v-if="byline" class="byline">{{ byline }}</p>
      </div>
      <div v-if="text.parts.length" class="size" role="group" aria-label="Schriftgröße">
        <button :disabled="size === 0" aria-label="Schrift kleiner" @click="size--">A−</button>
        <button :disabled="size === SIZES.length - 1" aria-label="Schrift größer" @click="size++">A+</button>
      </div>
    </header>

    <div class="verses" :style="{ fontSize: `${SIZES[size]}rem` }">
      <section v-for="(part, i) in text.parts" :key="i">
        <h2 v-if="part.heading">{{ part.heading }}</h2>
        <p v-for="(stanza, j) in part.stanzas" :key="j">
          <span v-for="(line, k) in stanza" :key="k">{{ line }}</span>
        </p>
      </section>
      <details v-for="(version, i) in text.versions" :key="`v${i}`">
        <summary>Andere Fassung lesen{{ version.label ? `: ${version.label}` : '' }}</summary>
        <p v-for="(stanza, j) in version.stanzas" :key="j">
          <span v-for="(line, k) in stanza" :key="k">{{ line }}</span>
        </p>
      </details>
    </div>

    <template v-if="!text.parts.length">
      <template v-if="text.links.length">
        <p class="note">Davon gibt es mehrere Texte. Welchen möchtest du lesen?</p>
        <ul class="links">
          <li v-for="l in text.links" :key="l.key"><button @click="$emit('open', l.key)">{{ l.title }}</button></li>
        </ul>
      </template>
      <p v-else class="note">Hier konnte ich den Text leider nicht herauslesen.</p>
    </template>

    <RouterLink v-if="text.article" class="big-button about" :to="{ name: 'lexikon', query: { artikel: text.article } }">
      📖 Mehr über das Lied im Lexikon
    </RouterLink>

    <footer>
      Quelle: {{ text.source }}, <a :href="text.url" target="_blank" rel="noopener">„{{ text.title }}“</a>,
      bearbeitet von <a :href="text.history" target="_blank" rel="noopener">diesen Autorinnen und Autoren</a>, Lizenz
      <a href="https://creativecommons.org/licenses/by-sa/4.0/deed.de" target="_blank" rel="noopener">CC BY-SA 4.0</a>.
      Hier ohne Fußnoten, Zeilen- und Seitenzahlen.
      <template v-if="text.source === 'Wikisource'">Die Schreibweise folgt dem alten Druck.</template>
    </footer>
  </article>
</template>

<style scoped>
header { display: flex; justify-content: space-between; align-items: flex-start; gap: 1rem; margin-bottom: 1rem; }
h1 { margin: 0; font-size: 2.2rem; line-height: 1.2; overflow-wrap: anywhere; hyphens: auto; }
.byline { margin: 0.2rem 0 0; font-size: 1.25rem; color: var(--muted); }
.size { flex: none; display: flex; gap: 0.5rem; }
.size button {
  min-width: 3.6rem;
  padding: 0.3rem 0.6rem;
  border: 3px solid var(--accent);
  border-radius: 14px;
  background: var(--card);
  color: var(--accent);
  font: inherit;
  font-size: 1.3rem;
  font-weight: 700;
  cursor: pointer;
}
.size button:hover:not(:disabled) { background: var(--accent-light); }
.size button:disabled { opacity: 0.4; cursor: default; }

.verses { padding: 1.2rem 1.6rem; border: 3px solid var(--border); border-radius: 20px; background: var(--card); line-height: 1.5; }
.verses:empty { display: none; }
.verses p { margin: 0 0 1.1em; }
.verses section:last-child p:last-child { margin-bottom: 0; }
/* Lange Verse brechen mit Einzug um, damit man den Zeilenanfang erkennt */
.verses span { display: block; padding-left: 1.2em; text-indent: -1.2em; overflow-wrap: break-word; }
h2 { margin: 1.2em 0 0.5em; font-size: 1.1em; line-height: 1.3; }
section:first-child h2 { margin-top: 0; }
details { margin-top: 0.8em; padding-top: 0.6em; border-top: 2px solid var(--border); }
summary { margin-bottom: 0.6em; font-size: 1.2rem; font-weight: 700; color: var(--accent); cursor: pointer; }

.note { font-size: 1.3rem; }
.links { list-style: none; margin: 0; padding: 0; display: grid; gap: 0.6rem; }
.links button {
  width: 100%;
  padding: 0.6rem 1.1rem;
  border: 3px solid var(--border);
  border-radius: 16px;
  background: var(--card);
  color: var(--text);
  font: inherit;
  font-size: 1.25rem;
  text-align: left;
  cursor: pointer;
}
.links button:hover { border-color: var(--accent); background: var(--accent-light); }
.about { margin-top: 1rem; font-size: 1.15rem; padding: 0.4rem 1.1rem; }
footer { overflow-wrap: anywhere; margin-top: 1.4rem; padding-top: 0.8rem; border-top: 2px solid var(--border); font-size: 0.85rem; line-height: 1.5; color: var(--muted); }
footer a { color: inherit; }

@media (max-height: 760px) {
  header { margin-bottom: 0.6rem; }
  h1 { font-size: 1.9rem; }
  .byline { font-size: 1.1rem; }
  .verses { padding: 0.8rem 1.2rem; }
}
</style>
