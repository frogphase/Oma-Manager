// Zentrale Liste aller Anwendungen im Oma-Manager.
// Neue App hinzufügen: Eintrag hier ergänzen + Komponente unter src/apps/<name>/ anlegen.
// hidden: true blendet die Kachel auf der Startseite aus, die App bleibt per Adresse erreichbar.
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
    description: 'Zahlenrätsel in drei Stufen',
    component: () => import('./apps/sudoku/SudokuGame.vue'),
  },
  {
    id: 'klicker',
    title: 'Klicker',
    icon: '⭐',
    description: 'Klicken, Punkte sammeln, Helfer kaufen',
    component: () => import('./apps/klicker/KlickerGame.vue'),
    hidden: true,
  },
  {
    id: 'nachschlagen',
    title: 'Nachschlagen',
    icon: '📖',
    description: 'Wissen aus Wikipedia, groß und einfach',
    component: () => import('./apps/nachschlagen/Nachschlagen.vue'),
    hidden: true, // noch im Test
  },
]
