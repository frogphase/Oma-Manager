// Sudoku-Generator für 4×4, 6×6 und 9×9.
// Erzeugt eine vollständige Lösung per Backtracking und entfernt dann Zahlen,
// solange das Rätsel eindeutig lösbar bleibt.

export const levels = [
  { id: 's4', label: 'Ganz leicht', hint: '4 × 4 Felder', size: 4, boxRows: 2, boxCols: 2, holes: 8 },
  { id: 's6', label: 'Leicht', hint: '6 × 6 Felder', size: 6, boxRows: 2, boxCols: 3, holes: 16 },
  { id: 's9', label: 'Klassisch', hint: '9 × 9 Felder', size: 9, boxRows: 3, boxCols: 3, holes: 38 },
]

function shuffle(list) {
  const a = [...list]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

function canPlace(grid, level, row, col, n) {
  const { size, boxRows, boxCols } = level
  for (let i = 0; i < size; i++) {
    if (grid[row * size + i] === n || grid[i * size + col] === n) return false
  }
  const r0 = row - (row % boxRows)
  const c0 = col - (col % boxCols)
  for (let r = r0; r < r0 + boxRows; r++) {
    for (let c = c0; c < c0 + boxCols; c++) {
      if (grid[r * size + c] === n) return false
    }
  }
  return true
}

function fill(grid, level) {
  const idx = grid.indexOf(0)
  if (idx === -1) return true
  const row = Math.floor(idx / level.size)
  const col = idx % level.size
  for (const n of shuffle(Array.from({ length: level.size }, (_, i) => i + 1))) {
    if (canPlace(grid, level, row, col, n)) {
      grid[idx] = n
      if (fill(grid, level)) return true
      grid[idx] = 0
    }
  }
  return false
}

// Zählt Lösungen, bricht bei 2 ab (wir brauchen nur „eindeutig ja/nein“)
function countSolutions(grid, level, limit = 2) {
  const idx = grid.indexOf(0)
  if (idx === -1) return 1
  const row = Math.floor(idx / level.size)
  const col = idx % level.size
  let count = 0
  for (let n = 1; n <= level.size && count < limit; n++) {
    if (canPlace(grid, level, row, col, n)) {
      grid[idx] = n
      count += countSolutions(grid, level, limit - count)
      grid[idx] = 0
    }
  }
  return count
}

export function generate(level) {
  const solution = new Array(level.size * level.size).fill(0)
  fill(solution, level)

  const puzzle = [...solution]
  let removed = 0
  for (const idx of shuffle(puzzle.map((_, i) => i))) {
    if (removed >= level.holes) break
    const backup = puzzle[idx]
    puzzle[idx] = 0
    if (countSolutions([...puzzle], level) === 1) {
      removed++
    } else {
      puzzle[idx] = backup
    }
  }
  return { puzzle, solution }
}
