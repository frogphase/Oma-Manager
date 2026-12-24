<script setup>
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { levels, generate, peersOf, rowOf, colOf } from './generator.js'
import Confetti from '../../components/Confetti.vue'

const MAX_MISTAKES = 3

const level = ref(null)
const cells = ref([]) // { value, given, solution }
const selected = ref(null)
const mistakes = ref(0)
const checking = ref(false) // „Zahlen prüfen“ gedrückt

const finished = computed(
  () => cells.value.length > 0 && cells.value.every((c) => c.value === c.solution),
)
const gameOver = computed(() => mistakes.value >= MAX_MISTAKES)
const locked = computed(() => finished.value || gameOver.value)

// Zahlen, die schon neunmal richtig im Gitter stehen
const doneNumbers = computed(() => {
  const count = new Array(10).fill(0)
  for (const c of cells.value) if (c.value === c.solution) count[c.value]++
  return count.map((n) => n === 9)
})

const message = computed(() => {
  if (finished.value) return '🎉 Wunderbar! Rätsel gelöst!'
  if (gameOver.value) return 'Das Spiel ist vorbei'
  if (checking.value) {
    return cells.value.some((_, i) => isUnfitting(i))
      ? 'Orange Zahlen sind noch falsch'
      : 'Bis jetzt ist alles richtig 👍'
  }
  if (selected.value !== null && isConflict(selected.value)) {
    return `Die ${cells.value[selected.value].value} gibt es hier schon`
  }
  return 'Feld anklicken, dann Zahl wählen'
})

function start(chosen) {
  level.value = chosen
  const { puzzle, solution } = generate(chosen)
  cells.value = puzzle.map((v, i) => ({ value: v, given: v !== 0, solution: solution[i] }))
  selected.value = cells.value.findIndex((c) => !c.given)
  mistakes.value = 0
  checking.value = false
}

function backToLevels() {
  level.value = null
  cells.value = []
  selected.value = null
}

function isRelated(i) {
  return selected.value !== null && peersOf[selected.value].includes(i)
}

function isSameNumber(i) {
  const s = selected.value
  if (s === null || s === i) return false
  const v = cells.value[s].value
  return v !== 0 && cells.value[i].value === v
}

// Eigene Zahl, die in Zeile, Spalte oder Kästchen schon vorkommt → rot.
// Von zwei gleichen eigenen Zahlen wird nur die falsche rot, nicht die richtige.
function isConflict(i) {
  const { value, given, solution } = cells.value[i]
  if (given || value === 0 || value === solution) return false
  return peersOf[i].some((j) => cells.value[j].value === value)
}

// Widerspricht (noch) keiner anderen Zahl, stimmt aber nicht mit der Lösung überein
function isUnfitting(i) {
  const { value, solution } = cells.value[i]
  return value !== 0 && value !== solution
}

// Dicke Linien zwischen den Kästchen
function borderClass(i) {
  return {
    'box-right': colOf(i) === 2 || colOf(i) === 5,
    'box-bottom': rowOf(i) === 2 || rowOf(i) === 5,
  }
}

function enter(n) {
  const i = selected.value
  if (i === null || locked.value) return
  const cell = cells.value[i]
  // Gleiche Zahl nochmal (z. B. Doppelklick) zählt nicht als neuer Fehler
  if (cell.given || cell.value === n || doneNumbers.value[n]) return
  cell.value = n
  checking.value = false
  if (isConflict(i)) mistakes.value++
}

function hint() {
  if (locked.value) return
  let i = selected.value
  if (i === null || cells.value[i].given || cells.value[i].value === cells.value[i].solution) {
    i = cells.value.findIndex((c) => c.value !== c.solution)
  }
  if (i === -1) return
  cells.value[i].value = cells.value[i].solution
  checking.value = false
  selected.value = i
}

function onKey(e) {
  if (!level.value || locked.value) return
  const n = Number(e.key)
  if (n >= 1 && n <= 9) return enter(n)
  if (e.key === 'Backspace' || e.key === 'Delete' || e.key === '0') return enter(0)

  const moves = { ArrowUp: -9, ArrowDown: 9, ArrowLeft: -1, ArrowRight: 1 }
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
  <!-- Auswahl der Schwierigkeit -->
  <section v-if="!level" class="level-select">
    <h2>🔢 Sudoku</h2>
    <p>Wie schwer soll das Rätsel heute sein?</p>
    <div class="levels">
      <button v-for="l in levels" :key="l.id" class="level-button" @click="start(l)">
        <span class="level-label">{{ l.label }}</span>
        <span class="level-hint">{{ l.hint }}</span>
      </button>
    </div>
    <p class="rules">
      So geht's: In jeder Zeile, jeder Spalte und jedem dick umrandeten Kästchen
      kommt jede Zahl genau einmal vor. Steht eine Zahl dort schon, wird sie rot.
      Nach drei Fehlern ist das Spiel vorbei.
    </p>
  </section>

  <!-- Spielfeld -->
  <section v-else class="game">
    <Confetti v-if="finished" />
    <div class="status" aria-live="polite">
      <span>{{ message }}</span>
      <span class="mistakes" :class="{ some: mistakes > 0 }">Fehler: {{ mistakes }}/{{ MAX_MISTAKES }}</span>
    </div>

    <div class="layout">
      <div class="board-area">
        <div class="board">
          <button
            v-for="(cell, i) in cells"
            :key="i"
            class="cell"
            :class="{
              given: cell.given,
              selected: selected === i,
              related: isRelated(i),
              same: isSameNumber(i),
              unfitting: checking && isUnfitting(i),
              wrong: isConflict(i),
              done: finished,
              ...borderClass(i),
            }"
            :aria-label="`Zeile ${rowOf(i) + 1}, Spalte ${colOf(i) + 1}: ${cell.value || 'leer'}${isConflict(i) ? ', falsch' : ''}`"
            :disabled="gameOver"
            @click="selected = i"
          >
            {{ cell.value || '' }}
          </button>
          <div v-if="gameOver" class="game-over" role="alert">
            <div class="game-over-box">
              <strong>Das Spiel ist vorbei</strong>
              <span>Das waren drei Fehler. Macht nichts!</span>
              <button class="big-button primary" @click="start(level)">🔄 Neues Rätsel</button>
            </div>
          </div>
        </div>
      </div>

      <div class="controls">
        <div class="numpad">
          <button
            v-for="n in 9"
            :key="n"
            class="num"
            :class="{ complete: doneNumbers[n] }"
            :disabled="locked || doneNumbers[n]"
            :aria-label="doneNumbers[n] ? `${n}, fertig` : `${n}`"
            @click="enter(n)"
          >
            {{ n }}
          </button>
        </div>
        <div class="tools">
          <button class="big-button" :disabled="locked" @click="enter(0)">⌫ Zahl löschen</button>
          <button class="big-button" :disabled="locked" @click="hint">💡 Tipp</button>
          <button class="big-button" :disabled="locked" @click="checking = true">🔍 Zahlen prüfen</button>
        </div>
      </div>
    </div>

    <div class="actions">
      <button class="big-button primary" @click="start(level)">🔄 Neues Rätsel</button>
      <button class="big-button" @click="backToLevels">Andere Stufe</button>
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
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  column-gap: 2.5rem;
}
.mistakes { color: var(--muted); white-space: nowrap; }
.mistakes.some { color: #c62828; }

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
  position: relative;
  flex: none;
  width: var(--board);
  height: var(--board);
  display: grid;
  grid-template-columns: repeat(9, 1fr);
  grid-template-rows: repeat(9, 1fr);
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
  font-size: calc(var(--board) / 9 * 0.55);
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
.cell.unfitting { color: #9a4b00; background: #ffdcae; }
/* Fehler: weiße Zahl auf Rot, damit er auch ohne genaues Hinsehen auffällt */
.cell.wrong { color: #fff; background: #c62828; }
.cell.selected.wrong { box-shadow: inset 0 0 0 4px #ffd966; }
.cell.done { background: var(--accent-light); color: var(--accent); }

/* Hinweis über dem Brett, wenn das Spiel nach drei Fehlern vorbei ist */
.game-over {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  background: rgba(253, 248, 239, 0.6);
}
.game-over-box {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.6rem;
  width: 88%;
  padding: 1rem 0.8rem;
  text-align: center;
  line-height: 1.3;
  background: var(--card);
  border: 4px solid var(--accent);
  border-radius: 20px;
}
.game-over-box strong { font-size: 1.5rem; }
.game-over-box .big-button { font-size: 1.2rem; padding: 0.5rem 1rem; white-space: nowrap; }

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
  grid-template-columns: repeat(3, 1fr);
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
button:disabled { cursor: default; }
.controls button:disabled { opacity: 0.45; }
/* Fertige Zahl: grau mit Häkchen */
.controls .num.complete {
  position: relative;
  opacity: 1;
  color: #a79c90;
  background: #e9e2d7;
  border-color: #d3c8b8;
  box-shadow: none;
}
.num.complete::after {
  content: '✓';
  position: absolute;
  top: 0.12rem;
  right: 0.15rem;
  font-size: 0.85rem;
  line-height: 1;
  color: var(--accent);
}

.actions {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 1rem;
  margin-top: 1.5rem;
}

/* Hohes, schmales Fenster: Zahlentasten unter das Brett */
@media (min-height: 761px) and (max-width: 700px) {
  .status { flex-direction: column; align-items: center; }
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
  .game-over-box { width: 94%; gap: 0.4rem; padding: 0.6rem 0.4rem; }
  .game-over-box strong { font-size: 1.2rem; }
  .game-over-box .big-button { font-size: 1.1rem; padding: 0.4rem 0.8rem; }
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
    flex-direction: column;
    align-items: center;
    flex-wrap: nowrap;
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
/* Sehr niedrig: Hinweis und Fehlerzähler in eine Zeile */
@media (max-height: 420px) and (min-width: 860px) {
  .status { flex-direction: row; justify-content: space-between; column-gap: 0; font-size: 1rem; white-space: nowrap; }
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
