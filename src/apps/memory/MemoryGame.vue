<script setup>
import { ref, computed, onUnmounted } from 'vue'
import { symbols, levels } from './symbols.js'
import Confetti from '../../components/Confetti.vue'

// Wie lange zwei falsche Karten offen bleiben – bewusst großzügig.
// Wer schneller weitermachen will, klickt einfach die nächste Karte an.
const MISMATCH_DELAY_MS = 1800

const level = ref(null)
const cards = ref([])
const openCards = ref([])
let coverTimer = null

const finished = computed(
  () => cards.value.length > 0 && cards.value.every((c) => c.matched),
)
const foundPairs = computed(() => cards.value.filter((c) => c.matched).length / 2)
// Zwei Anordnungen: normal und breit (für niedrige Fenster), umgeschaltet wird im CSS
const layout = computed(() => {
  if (!level.value) return {}
  const { pairs, cols, colsWide } = level.value
  return {
    '--cols-normal': cols,
    '--rows-normal': (pairs * 2) / cols,
    '--cols-wide': colsWide,
    '--rows-wide': (pairs * 2) / colsWide,
  }
})

function shuffle(list) {
  const a = [...list]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

function start(chosen) {
  level.value = chosen
  const picked = shuffle(symbols).slice(0, chosen.pairs)
  cards.value = shuffle(
    picked.flatMap((s, i) => [
      { id: `${i}a`, ...s, open: false, matched: false },
      { id: `${i}b`, ...s, open: false, matched: false },
    ]),
  )
  clearTimeout(coverTimer)
  openCards.value = []
}

function backToLevels() {
  clearTimeout(coverTimer)
  level.value = null
  cards.value = []
}

// Zwei falsche Karten wieder zudecken
function coverMismatch() {
  clearTimeout(coverTimer)
  openCards.value.forEach((c) => (c.open = false))
  openCards.value = []
}

function flip(card) {
  if (card.open || card.matched) return
  // Liegen noch zwei falsche Karten offen, deckt der nächste Klick sie sofort zu
  if (openCards.value.length === 2) coverMismatch()

  card.open = true
  openCards.value.push(card)

  if (openCards.value.length < 2) return

  const [a, b] = openCards.value
  if (a.emoji === b.emoji) {
    a.matched = b.matched = true
    openCards.value = []
  } else {
    coverTimer = setTimeout(coverMismatch, MISMATCH_DELAY_MS)
  }
}

onUnmounted(() => clearTimeout(coverTimer))
</script>

<template>
  <!-- Auswahl der Schwierigkeit -->
  <section v-if="!level" class="level-select">
    <h2>🃏 Memory</h2>
    <p>Wie viele Karten möchtest du heute?</p>
    <div class="levels">
      <button v-for="l in levels" :key="l.pairs" class="level-button" @click="start(l)">
        <span class="level-label">{{ l.label }}</span>
        <span class="level-hint">{{ l.hint }}</span>
      </button>
    </div>
  </section>

  <!-- Spielfeld -->
  <section v-else class="game" :style="layout">
    <Confetti v-if="finished" />
    <div class="status" aria-live="polite">
      <template v-if="finished">🎉 Wunderbar! Du hast alle Paare gefunden!</template>
      <template v-else>Gefunden: {{ foundPairs }} von {{ level.pairs }} Paaren</template>
    </div>

    <div class="board-area">
      <div class="board">
        <button
          v-for="card in cards"
          :key="card.id"
          class="card"
          :class="{ open: card.open || card.matched, matched: card.matched }"
          :aria-label="card.open || card.matched ? card.name : 'Verdeckte Karte'"
          @click="flip(card)"
        >
          <span class="card-inner">
            <span class="card-face card-back" aria-hidden="true">?</span>
            <span class="card-face card-front" aria-hidden="true">{{ card.emoji }}</span>
          </span>
        </button>
      </div>
    </div>

    <div class="actions">
      <button class="big-button primary" @click="start(level)">🔄 Neues Spiel</button>
      <button class="big-button" @click="backToLevels">Andere Kartenzahl</button>
    </div>
  </section>
</template>

<style scoped>
h2 { font-size: 2.4rem; margin: 0 0 0.5rem; }
.level-select p { font-size: 1.6rem; margin: 0 0 2rem; }

.levels {
  display: flex;
  flex-wrap: wrap;
  gap: 1.5rem;
}
.level-button {
  flex: 1 1 220px;
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 2rem 1rem;
  border: 3px solid var(--border);
  border-radius: 24px;
  background: var(--card);
  color: var(--text);
  font-family: inherit;
  cursor: pointer;
  box-shadow: 0 4px 0 var(--border);
}
.level-button:hover,
.level-button:focus-visible { border-color: var(--accent); background: var(--accent-light); }
.level-label { font-size: 2.2rem; font-weight: 700; }
.level-hint { font-size: 1.3rem; color: var(--muted); }

.status {
  font-size: 1.6rem;
  font-weight: 600;
  text-align: center;
  margin-bottom: 1rem;
  min-height: 2.4rem;
}

.game {
  --cols: var(--cols-normal);
  --rows: var(--rows-normal);
  --gap: 14px;
  /* Kleinste Kartengröße – darunter wird lieber gescrollt */
  --min-board: calc(var(--rows) * (64px + var(--gap)));
  flex: 1;
  display: grid;
  grid-template-rows: auto minmax(var(--min-board), 1fr) auto;
}

/* Die Spielfläche bekommt den freien Platz, die Kartengröße (--card) wird daraus
   berechnet (cqw/cqh). So passt es bei jeder Fenstergröße und Anzeigenskalierung. */
.board-area {
  container-type: size;
  display: flex;
  justify-content: center;
  align-items: flex-start;
}
.board {
  --card: max(
    40px,
    min(
      (100cqw - (var(--cols) - 1) * var(--gap)) / var(--cols),
      /* 4px Luft für den Kartenschatten */
      (100cqh - 4px - (var(--rows) - 1) * var(--gap)) / var(--rows)
    )
  );
  display: grid;
  grid-template-columns: repeat(var(--cols), var(--card));
  grid-auto-rows: var(--card);
  gap: var(--gap);
}

.card {
  padding: 0;
  border: none;
  background: none;
  cursor: pointer;
  perspective: 800px;
  font-family: inherit;
  line-height: 1;
}
.card-inner {
  position: relative;
  display: block;
  width: 100%;
  height: 100%;
  transition: transform 0.45s;
  transform-style: preserve-3d;
}
.card.open .card-inner { transform: rotateY(180deg); }

.card-face {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 18px;
  backface-visibility: hidden;
  border: 4px solid transparent;
}
.card-back {
  background: var(--card-back);
  color: rgba(255, 255, 255, 0.85);
  font-size: calc(var(--card) * 0.5);
  font-weight: 700;
  box-shadow: 0 4px 0 #2a5640;
}
.card:hover .card-back { background: #4a8c69; }
.card-front {
  background: var(--card);
  border-color: var(--border);
  font-size: calc(var(--card) * 0.6);
  transform: rotateY(180deg);
}
.card.matched .card-front {
  border-color: var(--accent);
  background: var(--accent-light);
}

.actions {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 1rem;
  margin-top: 1.5rem;
}

/* Niedriges Fenster (hohe Anzeigenskalierung): Text und Knöpfe neben das Spielfeld */
@media (max-height: 760px) and (min-width: 860px) {
  .game {
    --gap: 10px;
    min-height: var(--min-board);
    grid-template-columns: 1fr 12rem;
    grid-template-rows: auto 1fr;
    column-gap: 1.2rem;
  }
  .board-area { grid-row: 1 / 3; }
  .status { grid-column: 2; font-size: 1.3rem; line-height: 1.3; min-height: 0; }
  .actions {
    grid-column: 2;
    flex-direction: column;
    flex-wrap: nowrap;
    justify-content: flex-start;
    gap: 0.6rem;
    margin-top: 0;
  }
  .actions .big-button { font-size: 1.1rem; padding: 0.5rem 0.4rem; }
}
/* … und die Karten in weniger, dafür längeren Reihen */
@media (max-height: 600px) and (min-width: 860px) {
  .game { --cols: var(--cols-wide); --rows: var(--rows-wide); }
}
</style>
