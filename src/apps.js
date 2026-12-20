// Zentrale Liste aller Anwendungen im Oma-Manager.
// Neue App hinzufügen: Eintrag hier ergänzen + Komponente unter src/apps/<name>/ anlegen.
export const apps = [
  {
    id: 'memory',
    title: 'Memory',
    icon: '🃏',
    description: 'Finde die passenden Paare',
    component: () => import('./apps/memory/MemoryGame.vue'),
  },
  {
    id: 'sudoku',
    title: 'Sudoku',
    icon: '🔢',
    description: 'Zahlenrätsel in drei Größen',
    component: () => import('./apps/sudoku/SudokuGame.vue'),
  },
  {
    id: 'klicker',
    title: 'Klicker',
    icon: '⭐',
    description: 'Klicken, Punkte sammeln, Helfer kaufen',
    component: () => import('./apps/klicker/KlickerGame.vue'),
  },
]
