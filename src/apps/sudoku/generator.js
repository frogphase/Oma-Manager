// Sudoku-Generator (9×9) mit Schwierigkeitsgraden.
// Erzeugt eine vollständige Lösung und entfernt dann Zahlen, solange sich das Rätsel
// allein mit den Denkschritten der gewählten Stufe lösen lässt. Dadurch ist es immer
// eindeutig, und man muss nie raten. Rätsel, die schon mit den Schritten der leichteren
// Stufe (easier) aufgehen, werden verworfen.
//
// Denkschritte:
//   box  – im 3×3-Kästchen gibt es für eine Zahl nur noch einen Platz (am leichtesten)
//   line – in Zeile oder Spalte gibt es für eine Zahl nur noch einen Platz
//   cell – in ein Feld passt nur noch eine einzige Zahl (am schwersten zu sehen)

export const levels = [
  { id: 'leicht', label: 'Leicht', hint: 'Viele Zahlen vorgegeben', holes: 36, steps: ['box'] },
  { id: 'mittel', label: 'Mittel', hint: 'Etwas mehr zum Knobeln', holes: 45, steps: ['box', 'line'], easier: ['box'] },
  { id: 'schwer', label: 'Schwer', hint: 'Wenige Zahlen vorgegeben', holes: 52, steps: ['box', 'line', 'cell'], easier: ['box', 'line'] },
]

const ALL = 0b1111111110 // Bits 1–9
const MAX_ATTEMPTS = 200

export const rowOf = (i) => Math.floor(i / 9)
export const colOf = (i) => i % 9
export const boxOf = (i) => Math.floor(rowOf(i) / 3) * 3 + Math.floor(colOf(i) / 3)

const range = Array.from({ length: 81 }, (_, i) => i)
const groups = (of) => Array.from({ length: 9 }, (_, g) => range.filter((i) => of(i) === g))
const boxes = groups(boxOf)
const lines = [...groups(rowOf), ...groups(colOf)]

// Alle Felder, die sich mit Feld i Zeile, Spalte oder Kästchen teilen
export const peersOf = range.map((i) =>
  range.filter(
    (j) => j !== i && (rowOf(i) === rowOf(j) || colOf(i) === colOf(j) || boxOf(i) === boxOf(j)),
  ),
)

function shuffle(list) {
  const a = [...list]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

function fill(grid) {
  const idx = grid.indexOf(0)
  if (idx === -1) return true
  for (const n of shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9])) {
    if (peersOf[idx].some((j) => grid[j] === n)) continue
    grid[idx] = n
    if (fill(grid)) return true
    grid[idx] = 0
  }
  return false
}

// Lässt sich das Rätsel nur mit den erlaubten Denkschritten vollständig lösen?
export function solvable(puzzle, steps) {
  const grid = [...puzzle]
  const cand = grid.map((v, i) =>
    v ? 0 : peersOf[i].reduce((mask, j) => mask & ~(1 << grid[j]), ALL),
  )
  let open = grid.filter((v) => !v).length

  const place = (i, bit) => {
    grid[i] = Math.log2(bit)
    cand[i] = 0
    for (const j of peersOf[i]) cand[j] &= ~bit
    open--
  }
  const placeInGroups = (list) => {
    let found = false
    for (const group of list) {
      for (let n = 1; n <= 9; n++) {
        const spots = group.filter((i) => cand[i] & (1 << n))
        if (spots.length === 1) {
          place(spots[0], 1 << n)
          found = true
        }
      }
    }
    return found
  }
  const placeSingles = () => {
    let found = false
    for (let i = 0; i < 81; i++) {
      if (cand[i] && (cand[i] & (cand[i] - 1)) === 0) {
        place(i, cand[i])
        found = true
      }
    }
    return found
  }

  while (open > 0) {
    if (steps.includes('box') && placeInGroups(boxes)) continue
    if (steps.includes('line') && placeInGroups(lines)) continue
    if (steps.includes('cell') && placeSingles()) continue
    return false
  }
  return true
}

export function generate(level) {
  let best = null
  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
    const solution = new Array(81).fill(0)
    fill(solution)

    const puzzle = [...solution]
    let removed = 0
    for (const idx of shuffle(range)) {
      if (removed >= level.holes) break
      puzzle[idx] = 0
      if (solvable(puzzle, level.steps)) removed++
      else puzzle[idx] = solution[idx]
    }
    const hardEnough = !level.easier || !solvable(puzzle, level.easier)
    if (removed >= level.holes && hardEnough) return { puzzle, solution }
    if (!best || removed > best.removed) best = { puzzle, solution, removed }
  }
  return { puzzle: best.puzzle, solution: best.solution }
}
