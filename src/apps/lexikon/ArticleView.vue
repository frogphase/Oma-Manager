<script setup>
import { ref, onMounted, onUnmounted } from 'vue'
import { loadCredits, filePage } from './wikipedia.js'
import TextBlocks from './TextBlocks.vue'

const props = defineProps({ article: { type: Object, required: true } })
defineEmits(['open'])

const opened = ref(new Set())
const credit = ref(null)
const controller = new AbortController()
const history = `https://de.wikipedia.org/w/index.php?${new URLSearchParams({ title: props.article.title, action: 'history' })}`

function toggle(i) {
  const next = new Set(opened.value)
  if (!next.delete(i)) next.add(i)
  opened.value = next
}

onMounted(async () => {
  if (!props.article.image) return
  try {
    credit.value = (await loadCredits([props.article.file], controller.signal))[0]
  } catch {
    /* dann bleibt der Link zur Bildseite */
  }
})
onUnmounted(() => controller.abort())
</script>

<template>
  <article>
    <h1>{{ article.title }}</h1>

    <!-- Wort mit mehreren Bedeutungen -->
    <template v-if="article.meanings">
      <p class="description">Das Wort hat mehrere Bedeutungen. Welche meinst du?</p>
      <ul class="meanings">
        <li v-for="(m, i) in article.meanings" :key="i">
          <button @click="$emit('open', m.title)">{{ m.text }}</button>
        </li>
      </ul>
    </template>

    <template v-else>
      <p v-if="article.description" class="description">{{ article.description }}</p>
      <div class="intro">
        <figure v-if="article.image">
          <img :src="article.image.source" :width="article.image.width" :height="article.image.height" :alt="`Bild zu: ${article.title}`" />
          <figcaption>
            <template v-if="credit">
              Bild:
              <a :href="credit.page" target="_blank" rel="noopener">{{ credit.author }}</a><template v-if="credit.license">,
              <a v-if="credit.licenseUrl" :href="credit.licenseUrl" target="_blank" rel="noopener">{{ credit.license }}</a>
              <template v-else>{{ credit.license }}</template></template>
            </template>
            <a v-else :href="filePage(article.file)" target="_blank" rel="noopener">Bildnachweis</a>
          </figcaption>
        </figure>
        <TextBlocks :blocks="article.intro" />
        <p v-if="!article.intro.length">Zu diesem Artikel gibt es keine Einleitung.</p>
      </div>

      <RouterLink v-if="article.verse" class="big-button primary verse" :to="{ name: 'texte', query: { suche: article.verse } }">
        📜 Den ganzen Text suchen
      </RouterLink>

      <section v-if="article.sections.length" class="more">
        <h2>Möchtest du mehr wissen?</h2>
        <div v-for="(s, i) in article.sections" :key="i" class="section" :class="{ open: opened.has(i) }">
          <h3>
            <button :aria-expanded="opened.has(i)" :aria-controls="`abschnitt-${i}`" @click="toggle(i)">
              <span>{{ s.title }}</span>
              <span class="sign" aria-hidden="true">{{ opened.has(i) ? '−' : '+' }}</span>
            </button>
          </h3>
          <div v-if="opened.has(i)" :id="`abschnitt-${i}`" class="body">
            <TextBlocks :blocks="s.blocks" />
            <button class="big-button close" @click="toggle(i)">Zuklappen</button>
          </div>
        </div>
      </section>
    </template>

    <footer>
      Quelle: Wikipedia, <a :href="article.url" target="_blank" rel="noopener">Artikel „{{ article.title }}“</a>,
      geschrieben von <a :href="history" target="_blank" rel="noopener">diesen Autorinnen und Autoren</a>.
      Der Text steht unter der Lizenz
      <a href="https://creativecommons.org/licenses/by-sa/4.0/deed.de" target="_blank" rel="noopener">CC BY-SA 4.0</a>
      und ist hier gekürzt: Tabellen, Fußnoten, Literatur und weitere Bilder fehlen.
    </footer>
  </article>
</template>

<style scoped>
h1 { margin: 0; font-size: 2.4rem; line-height: 1.2; overflow-wrap: anywhere; hyphens: auto; }
.description { margin: 0.2rem 0 1rem; font-size: 1.25rem; color: var(--muted); }
.intro { font-size: 1.35rem; line-height: 1.6; }
.intro::after { content: ''; display: block; clear: both; }
figure { float: right; width: min(42%, 19rem); margin: 0.3rem 0 1rem 1.6rem; }
figure img { display: block; width: 100%; height: auto; max-height: 24rem; object-fit: contain; border-radius: 16px; background: #fff; }
figcaption { margin-top: 0.3rem; font-size: 0.75rem; line-height: 1.35; color: var(--muted); overflow-wrap: anywhere; }
figcaption a, footer a { color: inherit; }

.verse { font-size: 1.25rem; padding: 0.5rem 1.2rem; }

.more { margin-top: 1.5rem; }
h2 { margin: 0 0 0.7rem; font-size: 1.6rem; }
.section { margin-bottom: 0.7rem; border: 3px solid var(--border); border-radius: 18px; background: var(--card); overflow: clip; }
.section.open { border-color: var(--accent); }
h3 { margin: 0; }
h3 button {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 1rem;
  width: 100%;
  padding: 0.7rem 1.2rem;
  border: none;
  background: none;
  color: var(--text);
  font: inherit;
  font-size: 1.35rem;
  font-weight: 700;
  line-height: 1.3;
  text-align: left;
  cursor: pointer;
}
h3 button:hover { background: var(--accent-light); }
h3 button:focus-visible { outline-offset: -5px; }
.sign { font-size: 2rem; line-height: 1; color: var(--accent); }
.body { padding: 0.2rem 1.2rem 1.2rem; font-size: 1.25rem; line-height: 1.6; }
.close { font-size: 1.05rem; padding: 0.3rem 1rem; }

.meanings { list-style: none; margin: 0; padding: 0; display: grid; gap: 0.6rem; }
.meanings button {
  width: 100%;
  padding: 0.7rem 1.1rem;
  border: 3px solid var(--border);
  border-radius: 16px;
  background: var(--card);
  color: var(--text);
  font: inherit;
  font-size: 1.25rem;
  line-height: 1.35;
  text-align: left;
  cursor: pointer;
}
.meanings button:hover,
.meanings button:focus-visible { border-color: var(--accent); background: var(--accent-light); }

footer { overflow-wrap: anywhere; margin-top: 1.6rem; padding-top: 0.8rem; border-top: 2px solid var(--border); font-size: 0.85rem; line-height: 1.5; color: var(--muted); }

@media (max-height: 760px) {
  h1 { font-size: 2rem; }
  .description { font-size: 1.15rem; margin-bottom: 0.7rem; }
  figure img { max-height: 70vh; }
}
@media (max-width: 600px) {
  figure { float: none; width: 100%; margin: 0 0 1rem; }
}
</style>
