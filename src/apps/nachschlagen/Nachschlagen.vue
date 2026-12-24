<script setup>
import { ref, watch, computed, nextTick, onUnmounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { suggest, search, loadArticle } from './wikipedia.js'
import ArticleView from './ArticleView.vue'
import ImageCredit from './ImageCredit.vue'

const TYPING_PAUSE_MS = 350

// Suche und Artikel stehen in der Adresse (?suche=…&artikel=…),
// damit auch der Zurück-Knopf des Browsers funktioniert
const route = useRoute()
const router = useRouter()

const input = ref(null)
const term = ref('')
const hits = ref([])
const article = ref(null)
const state = ref('idle') // idle | loading | done | error
const searchedFor = ref('')
const reading = computed(() => typeof route.query.artikel === 'string')
const files = computed(() => hits.value.filter((h) => h.image && h.file).map((h) => h.file))

let controller = null
let typingTimer = null

// Führt eine Abfrage aus; eine ältere, noch laufende wird abgebrochen
async function run(job) {
  clearTimeout(typingTimer)
  controller?.abort()
  const own = (controller = new AbortController())
  state.value = 'loading'
  try {
    const result = await job(own.signal)
    if (own !== controller) return
    state.value = 'done'
    return result
  } catch {
    if (own === controller) state.value = 'error'
  }
}

async function runSearch(text, find) {
  const result = await run((signal) => find(text, signal))
  if (!result) return
  hits.value = result
  searchedFor.value = text
}

async function openRoute() {
  const { artikel, suche } = route.query
  if (route.name !== 'nachschlagen') return
  if (typeof artikel === 'string') {
    article.value = null
    window.scrollTo(0, 0)
    const result = await run((signal) => loadArticle(artikel, signal).then((a) => ({ a })))
    if (result) article.value = result.a
    return
  }
  article.value = null
  if (typeof suche === 'string' && suche) {
    term.value = suche
    if (searchedFor.value !== suche || state.value === 'error' || !hits.value.length) await runSearch(suche, search)
    else {
      controller?.abort()
      controller = null
      state.value = 'done'
    }
  } else {
    clear()
    nextTick(() => input.value?.focus())
  }
}

function clear() {
  clearTimeout(typingTimer)
  controller?.abort()
  controller = null
  term.value = ''
  hits.value = []
  searchedFor.value = ''
  state.value = 'idle'
}

function onType() {
  clearTimeout(typingTimer)
  const text = term.value.trim()
  if (text.length < 2) return
  typingTimer = setTimeout(() => runSearch(text, suggest), TYPING_PAUSE_MS)
}

function submit() {
  const text = term.value.trim()
  if (!text) return input.value?.focus()
  searchedFor.value = '' // auch bei gleichem Wort richtig suchen, nicht nur vorschlagen
  if (route.query.suche === text && !reading.value) runSearch(text, search)
  else router.push({ query: { suche: text } })
}

function open(title) {
  // Suchwort in der Adresse behalten, damit „Zurück“ wieder die Treffer zeigt
  const suche = term.value.trim() || undefined
  router.push({ query: { suche, artikel: title } })
}

const backToHits = () => router.push({ query: { suche: route.query.suche } })
const newSearch = () => (Object.keys(route.query).length ? router.push({ query: {} }) : clear())
const retry = () => (reading.value || route.query.suche ? openRoute() : onType())

watch(() => route.query, openRoute, { immediate: true })
onUnmounted(() => {
  clearTimeout(typingTimer)
  controller?.abort()
})
</script>

<template>
  <div class="lookup">
    <!-- Artikel lesen -->
    <template v-if="reading">
      <div class="nav">
        <button v-if="route.query.suche" class="big-button" @click="backToHits">← Zurück zu den Treffern</button>
        <button class="big-button" @click="newSearch">🔍 Neue Suche</button>
      </div>
      <ArticleView v-if="article" :key="article.title" :article="article" @open="open" />
      <p v-else-if="state === 'done'" class="message">Diesen Artikel gibt es leider nicht.</p>
    </template>

    <!-- Suchen -->
    <template v-else>
      <form role="search" @submit.prevent="submit">
        <label for="suchwort">Was möchtest du nachschlagen?</label>
        <div class="search">
          <input
            id="suchwort"
            ref="input"
            v-model="term"
            type="text"
            placeholder="zum Beispiel: Igel"
            autocomplete="off"
            enterkeyhint="search"
            maxlength="200"
            @input="onType"
          />
          <button class="big-button primary" type="submit">Suchen</button>
        </div>
      </form>

      <template v-if="hits.length && state !== 'error'">
        <p class="hint">Klick an, was du lesen möchtest:</p>
        <ul class="hits">
          <li v-for="h in hits" :key="h.title">
            <button class="hit" @click="open(h.title)">
              <img v-if="h.image" :src="h.image" alt="" />
              <span v-else class="no-image" aria-hidden="true">📖</span>
              <span class="hit-text">
                <strong>{{ h.title }}</strong>
                <span>{{ h.description }}</span>
              </span>
            </button>
          </li>
        </ul>
        <ImageCredit v-if="files.length" :key="files.join()" :files="files" />
      </template>
      <p v-else-if="state === 'done'" class="message">
        Zu „{{ searchedFor }}“ habe ich nichts gefunden. Vielleicht hilft ein anderes oder ein kürzeres Wort?
      </p>
    </template>

    <p v-if="state === 'loading' && (reading || !hits.length)" class="message" role="status">Einen Moment, ich schaue nach …</p>
    <div v-if="state === 'error'" class="message" role="alert">
      <p>Das hat gerade nicht geklappt. Vielleicht ist das Internet kurz weg.</p>
      <button class="big-button primary" @click="retry">Noch einmal versuchen</button>
    </div>
  </div>
</template>

<style scoped>
.lookup { width: 100%; max-width: 1000px; margin: 0 auto; }
label { display: block; margin-bottom: 0.6rem; font-size: 1.7rem; font-weight: 700; line-height: 1.3; }
.search { display: flex; gap: 0.8rem; }
.search input {
  flex: 1;
  min-width: 0;
  padding: 0.6rem 1rem;
  border: 4px solid var(--accent);
  border-radius: 16px;
  background: #fff;
  color: var(--text);
  font: inherit;
  font-size: 1.6rem;
}
.search input::placeholder { color: #85776b; }

.hint { margin: 1.2rem 0 0.6rem; font-size: 1.2rem; color: var(--muted); }
.hits { list-style: none; margin: 0; padding: 0; display: grid; gap: 0.8rem; grid-template-columns: repeat(auto-fill, minmax(min(100%, 21rem), 1fr)); }
.hit {
  display: flex;
  align-items: center;
  gap: 1rem;
  width: 100%;
  height: 100%;
  min-height: 6.4rem;
  padding: 0.6rem;
  border: 3px solid var(--border);
  border-radius: 18px;
  background: var(--card);
  color: var(--text);
  font: inherit;
  line-height: 1.3;
  text-align: left;
  cursor: pointer;
  box-shadow: 0 4px 0 var(--border);
}
.hit:hover,
.hit:focus-visible { border-color: var(--accent); background: var(--accent-light); }
.hit img,
.no-image { flex: none; width: 5rem; height: 5rem; border-radius: 12px; background: #f1ebe0; }
.hit img { object-fit: cover; }
.no-image { display: grid; place-items: center; font-size: 2.6rem; }
.hit-text { display: flex; flex-direction: column; min-width: 0; overflow-wrap: anywhere; hyphens: auto; }
.hit-text strong { font-size: 1.35rem; }
.hit-text span { font-size: 1.05rem; color: var(--muted); }

.nav { display: flex; flex-wrap: wrap; gap: 0.8rem; margin-bottom: 1.2rem; }
.nav .big-button { font-size: 1.15rem; padding: 0.4rem 1.1rem; }
.message { margin: 1.5rem 0; font-size: 1.4rem; }
.message p { margin: 0 0 1rem; }

@media (max-height: 760px) {
  label { font-size: 1.45rem; margin-bottom: 0.4rem; }
  .search input { font-size: 1.4rem; padding: 0.35rem 0.9rem; }
  .search .big-button { font-size: 1.25rem; padding: 0.4rem 1.2rem; }
  .hint { margin: 0.7rem 0 0.4rem; font-size: 1.1rem; }
  .nav { margin-bottom: 0.8rem; }
}
</style>
