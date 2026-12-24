<script setup>
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { levels, generate } from './generator.js'

const level = ref(null)
const cells = ref([]) // { value, given, solution }
const selected = ref(null)
const showErrors = ref(false)

const size = computed(() => level.value?.size ?? 9)
const numbers = computed(() => Array.from({ length: size.value }, (_, i) => i + 1))
const finished = computed(
  () => cells.value.length > 0 && cells.value.every((c) => c.value === c.solution),
)
const filledCount = computed(() => cells.value.filter((c) => c.value).length)

function start(chosen) {
  level.value = chosen
  const { puzzle, solution } = generate(chosen)
  cells.value = puzzle.map((v, i) => ({ value: v, given: v !== 0, solution: solution[i] }))
  selected.value = cells.value.findIndex((c) => !c.given)
  showErrors.value = false
}

function backToLevels() {
  level.value = null
  cells.value = []
  selected.value = null
}

const rowOf = (i) => Math.floor(i / size.value)
const colOf = (i) => i % size.value
const boxOf = (i) =>
  Math.floor(rowOf(i) / level.value.boxRows) * level.value.boxRows +
  Math.floor(colOf(i) / level.value.boxCols)

function isRelated(i) {
  const s = selected.value
  if (s === null || s === i) return false
  return rowOf(i) === rowOf(s) || colOf(i) === colOf(s) || boxOf(i) === boxOf(s)
}

function isSameNumber(i) {
  const s = selected.value
  if (s === null || s === i) return false
  const v = cells.value[s].value
  return v !== 0 && cells.value[i].value === v
}

function isWrong(cell) {
  return showErrors.value && !cell.given && cell.value !== 0 && cell.value !== cell.solution
}

// Dicke Linien zwischen den Kästchen
function borderClass(i) {
  const r = rowOf(i)
  const c = colOf(i)
  return {
    'box-right': (c + 1) % level.value.boxCols === 0 && c < size.value - 1,
    'box-bottom': (r + 1) % level.value.boxRows === 0 && r < size.value - 1,
  }
}

function enter(n) {
  const i = selected.value
  if (i === null || finished.value) return
  const cell = cells.value[i]
  if (cell.given) return
  cell.value = n
}

function hint() {
  let i = selected.value
  if (i === null || cells.value[i].given || cells.value[i].value === cells.value[i].solution) {
    i = cells.value.findIndex((c) => c.value !== c.solution)
  }
  if (i === -1) return
  cells.value[i].value = cells.value[i].solution
  selected.value = i
}

function onKey(e) {
  if (!level.value) return
  const n = Number(e.key)
  if (n >= 1 && n <= size.value) return enter(n)
  if (e.key === 'Backspace' || e.key === 'Delete' || e.key === '0') return enter(0)

  const moves = { ArrowUp: -size.value, ArrowDown: size.value, ArrowLeft: -1, ArrowRight: 1 }
  if (moves[e.key] !== undefined && selected.value !== null) {
    e.preventDefault()
    const next = selected.value + moves[e.key]
    if (next >= 0 && next < cells.value.length) selected.value = next
  }
}

onMounted(() => window.addEventListener('keydown', onKey))
onUnmounted(() => window.removeEventListener('keydown', onKey))
</script>

<template>
  <!-- Auswahl der Größe -->
  <section v-if="!level" class="level-select">
    <h2>🔢 Sudoku</h2>
    <p>Wie groß soll das Rätsel heute sein?</p>
    <div class="levels">
      <button v-for="l in levels" :key="l.id" class="level-button" @click="start(l)">
        <span class="level-label">{{ l.label }}</span>
        <span class="level-hint">{{ l.hint }}</span>
      </button>
    </div>
    <p class="rules">
      So geht's: In jeder Zeile, jeder Spalte und jedem dick umrandeten Kästchen
      kommt jede Zahl genau einmal vor.
    </p>
  </section>

  <!-- Spielfeld -->
  <section v-else class="game">
    <div class="status" aria-live="polite">
      <template v-if="finished">🎉 Wunderbar! Das Rätsel ist gelöst!</template>
      <template v-else>Feld anklicken, dann Zahl wählen</template>
    </div>

    <div class="layout">
      <div class="board-area">
        <div class="board" :class="`size-${size}`" :style="{ '--size': size }">
          <button
            v-for="(cell, i) in cells"
            :key="i"
            class="cell"
            :class="{
              given: cell.given,
              selected: selected === i,
              related: isRelated(i),
              same: isSameNumber(i),
              wrong: isWrong(cell),
              done: finished,
              ...borderClass(i),
            }"
            :aria-label="`Zeile ${rowOf(i) + 1}, Spalte ${colOf(i) + 1}: ${cell.value || 'leer'}`"
            @click="selected = i"
          >
            {{ cell.value || '' }}
          </button>
        </div>
      </div>

      <div class="controls">
        <div class="numpad" :style="{ '--pad-cols': size === 4 ? 2 : 3 }">
          <button v-for="n in numbers" :key="n" class="num" :disabled="finished" @click="enter(n)">
            {{ n }}
          </button>
        </div>
        <div class="tools">
          <button class="big-button" :disabled="finished" @click="enter(0)">⌫ Zahl löschen</button>
          <button class="big-button" :disabled="finished" @click="hint">💡 Tipp</button>
          <button
            class="big-button"
            :class="{ active: showErrors }"
            :disabled="finished"
            @click="showErrors = !showErrors"
          >
            {{ showErrors ? '✔ Fehler sichtbar' : '🔍 Fehler zeigen' }}
          </button>
        </div>
      </div>
    </div>

    <div class="actions">
      <button class="big-button primary" @click="start(level)">🔄 Neues Rätsel</button>
      <button class="big-button" @click="backToLevels">Andere Größe</button>
    </div>
  </section>
</template>

<style scoped>
h2 { font-size: 2.4rem; margin: 0 0 0.5rem; }
.level-select p { font-size: 1.6rem; margin: 0 0 2rem; }
.level-select .rules { font-size: 1.3rem; color: var(--muted); margin-top: 2rem; max-width: 40em; }

.levels { display: flex; flex-wrap: wrap; gap: 1.5rem; }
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
  font-size: 1.5rem;
  font-weight: 600;
  text-align: center;
  margin-bottom: 1rem;
  min-height: 2.3rem;
}

.game {
  flex: 1;
  display: flex;
  flex-direction: column;
}
.layout {
  flex: 1;
  display: flex;
  justify-content: center;
  gap: 2rem;
}

/* Die Brettfläche bekommt den freien Platz, die Brettgröße (--board) wird daraus
   berechnet (cqw/cqh). So passt es bei jeder Fenstergröße und Anzeigenskalierung. */
.board-area {
  flex: 0 1 640px;
  min-width: 0;
  min-height: 280px;
  container-type: size;
  display: flex;
  justify-content: center;
  align-items: flex-start;
}
.board {
  /* nie höher als das Fenster, damit das Brett immer ganz zu sehen ist */
  --board: min(100cqw, 100cqh, 640px, max(280px, 100vh - 1.5rem));
  flex: none;
  width: var(--board);
  height: var(--board);
  display: grid;
  grid-template-columns: repeat(var(--size), 1fr);
  grid-template-rows: repeat(var(--size), 1fr);
  border: 4px solid var(--text);
  border-radius: 10px;
  overflow: hidden;
  background: var(--card);
}

.cell {
  border: 1px solid #c9bba8;
  border-width: 0 1px 1px 0;
  background: var(--card);
  color: #1f5fa8;
  font-family: inherit;
  font-size: calc(var(--board) / var(--size) * 0.55);
  font-weight: 600;
  padding: 0;
  cursor: pointer;
  line-height: 1;
}
.cell.box-right { border-right: 3px solid var(--text); }
.cell.box-bottom { border-bottom: 3px solid var(--text); }
.cell.given { color: var(--text); font-weight: 800; cursor: default; }
.cell.related { background: #f4ede2; }
.cell.same { background: #fbe6a8; }
.cell.selected { background: #ffd966; outline: none; }
.cell.wrong { color: #c0392b; background: #fbe0dc; }
.cell.selected.wrong { background: #f6c3bb; }
.cell.done { background: var(--accent-light); color: var(--accent); }

.controls {
  display: flex;
  flex-direction: column;
  gap: 0.6rem;
  width: 260px;
}
.tools {
  display: flex;
  flex-direction: column;
  gap: 0.6rem;
}
.numpad {
  display: grid;
  grid-template-columns: repeat(var(--pad-cols), 1fr);
  gap: 0.6rem;
  margin-bottom: 0.4rem;
}
.num {
  height: clamp(3.2rem, calc((100vh - 560px) / 3), 5rem);
  font-size: 2rem;
  font-weight: 700;
  font-family: inherit;
  border: 3px solid var(--accent);
  border-radius: 16px;
  background: var(--card);
  color: var(--accent);
  cursor: pointer;
  box-shadow: 0 3px 0 var(--border);
}
.num:hover:not(:disabled) { background: var(--accent-light); }
.controls .big-button { font-size: 1.2rem; text-align: left; padding: 0.6rem 1.2rem; }
.controls .big-button.active { background: var(--accent-light); }
button:disabled { opacity: 0.45; cursor: default; }

.actions {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 1rem;
  margin-top: 1.5rem;
}

/* Hohes, schmales Fenster: Zahlentasten unter das Brett */
@media (min-height: 761px) and (max-width: 700px) {
  .layout { flex-direction: column; align-items: center; justify-content: flex-start; }
  .board-area { flex: none; width: 100%; max-width: 640px; aspect-ratio: 1; }
}

/* Niedriges Fenster (hohe Anzeigenskalierung): Brett links über die volle Höhe,
   Zahlen und Knöpfe rechts daneben */
@media (max-height: 760px) {
  .game {
    display: grid;
    min-height: 280px;
    grid-template-columns: 1fr auto 11rem;
    grid-template-rows: auto auto 1fr;
    grid-template-areas:
      'board status status'
      'board numpad tools'
      'board numpad actions';
    column-gap: 1rem;
  }
  .layout,
  .controls { display: contents; }
  .board-area { grid-area: board; min-height: 0; }
  .status {
    grid-area: status;
    /* Breite geben die Tasten vor, nicht der Text */
    width: 0;
    min-width: 100%;
    font-size: 1.1rem;
    line-height: 1.3;
    min-height: 0;
    margin-bottom: 0.5rem;
  }
  .numpad { grid-area: numpad; width: 11rem; margin: 0; align-self: start; }
  .num { height: clamp(3rem, calc((100vh - 9rem) / 4), 5rem); }
  .tools { grid-area: tools; gap: 0.4rem; }
  .actions {
    grid-area: actions;
    flex-direction: column;
    flex-wrap: nowrap;
    justify-content: flex-start;
    gap: 0.4rem;
    margin-top: 0.4rem;
  }
  .tools .big-button,
  .actions .big-button {
    font-size: 1.05rem;
    text-align: left;
    padding: 0.2rem 0.8rem;
    line-height: 1.3;
    white-space: nowrap;
  }
}
/* … und dabei auch schmal: Knöpfe unter die Zahlen */
@media (max-height: 760px) and (max-width: 859px) {
  .game {
    grid-template-columns: 1fr 11rem;
    grid-template-rows: auto auto auto 1fr;
    grid-template-areas:
      'board status'
      'board numpad'
      'board tools'
      'board actions';
  }
  .tools { margin-top: 0.6rem; }
}
</style>
