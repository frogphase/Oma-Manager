<script setup>
// Gemeinsame Suchseite für Lexikon und Gedichte & Lieder:
// Suchfeld → Trefferliste → Lesen. Was gesucht und wie gelesen wird, bestimmt die App.
import { ref, watch, computed, nextTick, onUnmounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'

const props = defineProps({
  label: { type: String, required: true },
  placeholder: { type: String, required: true },
  // suggest(text, signal), search(text, signal) → { hits, more }, load(key, signal) → Inhalt oder null
  source: { type: Object, required: true },
})

const TYPING_PAUSE_MS = 350

// Suche und geöffneter Eintrag stehen in der Adresse (?suche=…&artikel=…),
// damit auch der Zurück-Knopf des Browsers funktioniert
const route = useRoute()
const router = useRouter()
const ownRoute = route.name

const input = ref(null)
const term = ref('')
const hits = ref([])
const more = ref(null)
const loadingMore = ref(false)
const item = ref(null)
const state = ref('idle') // idle | loading | done | error
const searchedFor = ref('')
const onlySuggested = ref(false)
const reading = computed(() => typeof route.query.artikel === 'string')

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

async function runSearch(text, suggesting) {
  if (!suggesting) {
    // Alte Treffer nicht stehen lassen, sonst wirken sie wie das neue Ergebnis
    hits.value = []
    more.value = null
  }
  const find = suggesting ? props.source.suggest : props.source.search
  const result = await run((signal) => find(text, signal))
  if (!result) return
  hits.value = result.hits
  more.value = result.more ?? null
  searchedFor.value = text
  onlySuggested.value = suggesting
}

async function showMore() {
  const own = controller
  loadingMore.value = true
  try {
    const result = await more.value(own?.signal)
    if (own !== controller) return
    const known = new Set(hits.value.map((h) => h.key))
    hits.value = [...hits.value, ...result.hits.filter((h) => !known.has(h.key))]
    more.value = result.more ?? null
  } catch {
    if (own === controller) state.value = 'error'
  } finally {
    loadingMore.value = false
  }
}

async function openRoute() {
  if (route.name !== ownRoute) return
  const { artikel, suche } = route.query
  item.value = null
  if (typeof artikel === 'string') {
    window.scrollTo(0, 0)
    const result = await run((signal) => props.source.load(artikel, signal).then((found) => ({ found })))
    if (result) item.value = result.found
    return
  }
  if (typeof suche === 'string' && suche) {
    term.value = suche
    if (searchedFor.value !== suche || state.value === 'error' || !hits.value.length) return runSearch(suche, false)
    controller?.abort()
    controller = new AbortController()
    state.value = 'done'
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
  more.value = null
  searchedFor.value = ''
  state.value = 'idle'
}

function onType() {
  clearTimeout(typingTimer)
  const text = term.value.trim()
  if (text.length < 2) return
  typingTimer = setTimeout(() => runSearch(text, true), TYPING_PAUSE_MS)
}

function submit() {
  const text = term.value.trim()
  if (!text) return input.value?.focus()
  searchedFor.value = '' // auch bei gleichem Wort richtig suchen, nicht nur vorschlagen
  if (route.query.suche === text) runSearch(text, false)
  else router.push({ query: { suche: text } })
}

function open(key) {
  // Suchwort in der Adresse behalten, damit „Zurück“ wieder die Treffer zeigt
  router.push({ query: { suche: term.value.trim() || undefined, artikel: key } })
}

const backToHits = () => router.push({ query: { suche: route.query.suche } })
const newSearch = () => (Object.keys(route.query).length ? router.push({ query: {} }) : clear())
const retry = () => (reading.value || route.query.suche === term.value.trim() ? openRoute() : submit())

watch(() => route.query, openRoute, { immediate: true })
onUnmounted(() => {
  clearTimeout(typingTimer)
  controller?.abort()
})
</script>

<template>
  <div class="lookup">
    <!-- Lesen -->
    <template v-if="reading">
      <div class="nav">
        <button v-if="route.query.suche" class="big-button" @click="backToHits">← Zurück zu den Treffern</button>
        <button class="big-button" @click="newSearch">🔍 Neue Suche</button>
      </div>
      <slot v-if="item" name="reader" :item="item" :open="open" />
      <p v-else-if="state === 'done'" class="message">Das habe ich leider nicht gefunden.</p>
    </template>

    <!-- Suchen -->
    <template v-else>
      <form role="search" @submit.prevent="submit">
        <label for="suchwort">{{ label }}</label>
        <div class="search">
          <input
            id="suchwort"
            ref="input"
            v-model="term"
            type="text"
            :placeholder="placeholder"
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
          <li v-for="h in hits" :key="h.key">
            <button class="hit" @click="open(h.key)">
              <img v-if="h.image" :src="h.image" alt="" />
              <span v-else class="no-image" aria-hidden="true">{{ h.icon }}</span>
              <span class="hit-text">
                <strong>{{ h.title }}</strong>
                <span>{{ h.description }}</span>
                <em v-if="h.preview">„{{ h.preview }}“</em>
              </span>
            </button>
          </li>
        </ul>
        <button v-if="more" class="big-button more" :disabled="loadingMore" @click="showMore">
          {{ loadingMore ? 'Einen Moment …' : 'Mehr Treffer zeigen' }}
        </button>
      </template>
      <p v-else-if="state === 'done' && onlySuggested" class="message">Drück auf „Suchen“, dann schaue ich gründlicher nach.</p>
      <p v-else-if="state === 'done'" class="message">
        Zu „{{ searchedFor }}“ habe ich nichts gefunden. Vielleicht hilft ein anderes oder ein kürzeres Wort?
      </p>
      <slot v-if="state === 'done'" name="after" :hits="hits" :term="searchedFor" />
      <slot v-if="state === 'idle'" name="start" />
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
.hit-text span,
.hit-text em { font-size: 1.05rem; color: var(--muted); }
.more { margin-top: 1rem; font-size: 1.2rem; padding: 0.5rem 1.2rem; }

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
