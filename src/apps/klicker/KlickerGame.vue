<script setup>
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { upgrades, priceOf } from './upgrades.js'

const STORAGE_KEY = 'oma-manager.klicker'

const points = ref(0)
const owned = ref(Object.fromEntries(upgrades.map((u) => [u.id, 0])))
const pressed = ref(false)

// Wie viele Punkte gibt ein Klick, wie viele kommen pro Sekunde von allein?
const perClick = computed(
  () => 1 + upgrades.reduce((sum, u) => sum + (u.perClick ?? 0) * owned.value[u.id], 0),
)
const perSecond = computed(() =>
  upgrades.reduce((sum, u) => sum + (u.perSecond ?? 0) * owned.value[u.id], 0),
)

const shownPoints = computed(() => Math.floor(points.value).toLocaleString('de-DE'))
const format = (n) => Math.floor(n).toLocaleString('de-DE')

function click() {
  points.value += perClick.value
  pressed.value = true
  setTimeout(() => (pressed.value = false), 120)
}

function price(u) {
  return priceOf(u, owned.value[u.id])
}

function canBuy(u) {
  return points.value >= price(u)
}

function buy(u) {
  if (!canBuy(u)) return
  points.value -= price(u)
  owned.value[u.id]++
  save()
}

function reset() {
  if (!confirm('Wirklich ganz von vorne anfangen? Alle Punkte und Helfer sind dann weg.')) return
  points.value = 0
  for (const u of upgrades) owned.value[u.id] = 0
  save()
}

// Spielstand im Browser merken, damit nichts verloren geht
function save() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ points: points.value, owned: owned.value }))
  } catch {
    /* Speichern nicht möglich – Spiel läuft trotzdem */
  }
}

function load() {
  try {
    const data = JSON.parse(localStorage.getItem(STORAGE_KEY))
    if (!data) return
    points.value = Number(data.points) || 0
    for (const u of upgrades) owned.value[u.id] = Number(data.owned?.[u.id]) || 0
  } catch {
    /* kaputter Spielstand – einfach neu anfangen */
  }
}

let tickTimer
let saveTimer
let lastTick

function tick() {
  const now = Date.now()
  points.value += (perSecond.value * (now - lastTick)) / 1000
  lastTick = now
}

onMounted(() => {
  load()
  lastTick = Date.now()
  tickTimer = setInterval(tick, 100)
  saveTimer = setInterval(save, 5000)
  window.addEventListener('beforeunload', save)
})

onUnmounted(() => {
  clearInterval(tickTimer)
  clearInterval(saveTimer)
  window.removeEventListener('beforeunload', save)
  save()
})
</script>

<template>
  <div class="klicker">
    <section class="play">
      <h2>Klicker</h2>
      <p class="points" aria-live="polite">
        <span class="points-number">{{ shownPoints }}</span>
        <span class="points-label">Punkte</span>
      </p>
      <p class="rates">
        {{ format(perClick) }} pro Klick
        <template v-if="perSecond > 0"> · {{ format(perSecond) }} pro Sekunde von allein</template>
      </p>

      <button class="click-button" :class="{ pressed }" @click="click">
        <span aria-hidden="true">⭐</span>
        <span class="click-text">Klick mich!</span>
      </button>
    </section>

    <section class="shop">
      <h3>Helfer kaufen</h3>
      <ul class="upgrade-list">
        <li v-for="u in upgrades" :key="u.id">
          <button class="upgrade" :disabled="!canBuy(u)" @click="buy(u)">
            <span class="upgrade-icon" aria-hidden="true">{{ u.icon }}</span>
            <span class="upgrade-info">
              <span class="upgrade-name">
                {{ u.name }}
                <span v-if="owned[u.id]" class="upgrade-owned">× {{ owned[u.id] }}</span>
              </span>
              <span class="upgrade-desc">{{ u.description }}</span>
            </span>
            <span class="upgrade-price">{{ format(price(u)) }}<small>Punkte</small></span>
          </button>
        </li>
      </ul>
      <button class="big-button reset" @click="reset">Von vorne anfangen</button>
    </section>
  </div>
</template>

<style scoped>
.klicker {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 2.5rem;
  align-items: start;
}
@media (max-width: 900px) {
  .klicker { grid-template-columns: 1fr; }
}

h2 { font-size: 2.4rem; margin: 0; }
h3 { font-size: 2rem; margin: 0 0 1rem; }

.play {
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
}

.points {
  margin: 1rem 0 0;
  display: flex;
  flex-direction: column;
  line-height: 1.1;
}
.points-number { font-size: 4.5rem; font-weight: 800; color: var(--accent); }
.points-label { font-size: 1.6rem; color: var(--muted); }

.rates { font-size: 1.3rem; color: var(--muted); margin: 0.5rem 0 2rem; min-height: 2rem; }

.click-button {
  width: min(100%, 340px);
  aspect-ratio: 1;
  border-radius: 50%;
  border: 6px solid var(--accent);
  background: var(--accent-light);
  box-shadow: 0 10px 0 var(--card-back);
  cursor: pointer;
  font-family: inherit;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 0.5rem;
  font-size: 7rem;
  line-height: 1;
  transition: transform 0.08s, box-shadow 0.08s;
  user-select: none;
}
.click-button:hover { background: #d3eadb; }
.click-button.pressed,
.click-button:active {
  transform: translateY(8px) scale(0.97);
  box-shadow: 0 2px 0 var(--card-back);
}
.click-text { font-size: 2rem; font-weight: 700; color: var(--accent); }

.upgrade-list {
  list-style: none;
  margin: 0 0 1.5rem;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 1rem;
}
.upgrade {
  width: 100%;
  display: flex;
  align-items: center;
  gap: 1rem;
  padding: 1rem 1.2rem;
  border: 3px solid var(--accent);
  border-radius: 20px;
  background: var(--card);
  color: var(--text);
  font-family: inherit;
  text-align: left;
  cursor: pointer;
  box-shadow: 0 4px 0 var(--border);
}
.upgrade:hover:not(:disabled),
.upgrade:focus-visible { background: var(--accent-light); }
.upgrade:disabled {
  cursor: default;
  border-color: var(--border);
  opacity: 0.55;
}
.upgrade-icon { font-size: 3rem; line-height: 1; }
.upgrade-info { flex: 1; display: flex; flex-direction: column; }
.upgrade-name { font-size: 1.5rem; font-weight: 700; }
.upgrade-owned { color: var(--accent); margin-left: 0.4rem; }
.upgrade-desc { font-size: 1.15rem; color: var(--muted); }
.upgrade-price {
  font-size: 1.5rem;
  font-weight: 700;
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  line-height: 1.1;
}
.upgrade-price small { font-size: 1rem; font-weight: 400; color: var(--muted); }

.reset { font-size: 1.1rem; border-color: var(--border); color: var(--muted); }
</style>
