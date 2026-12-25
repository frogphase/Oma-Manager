// Zentrale Liste aller Anwendungen im Oma-Manager.
// Neue App hinzufügen: Eintrag hier ergänzen + Komponente unter src/apps/<name>/ anlegen.
// area: auf welcher Übersicht die Kachel erscheint. „spiele“ ist die Startseite (#/),
//       „suche“ ist die eigene Übersicht #/suche. Beide verlinken bewusst nicht aufeinander.
// hidden: true blendet die Kachel aus, die App bleibt per Adresse erreichbar.
export const apps = [
  {
    id: 'memory',
    area: 'spiele',
    title: 'Memory',
    icon: '🃏',
    description: 'Finde die passenden Paare',
    component: () => import('./apps/memory/MemoryGame.vue'),
  },
  {
    id: 'sudoku',
    area: 'spiele',
    title: 'Sudoku',
    icon: '🔢',
    description: 'Zahlenrätsel in drei Stufen',
    component: () => import('./apps/sudoku/SudokuGame.vue'),
  },
  {
    id: 'klicker',
    area: 'spiele',
    title: 'Klicker',
    icon: '⭐',
    description: 'Klicken, Punkte sammeln, Helfer kaufen',
    component: () => import('./apps/klicker/KlickerGame.vue'),
    hidden: true,
  },
  {
    id: 'lexikon',
    area: 'suche',
    title: 'Lexikon',
    icon: '📖',
    description: 'Wissen nachschlagen',
    component: () => import('./apps/lexikon/Lexikon.vue'),
  },
  {
    id: 'texte',
    area: 'suche',
    title: 'Gedichte & Lieder',
    icon: '📜',
    description: 'Texte suchen und lesen',
    component: () => import('./apps/texte/Texte.vue'),
  },
]

export const areas = {
  spiele: { route: 'home', title: 'Omas Ecke', heading: '🌻 Omas Ecke', back: '← Zurück zur Übersicht', welcome: 'Schön, dass du da bist! Was möchtest du machen?' },
  suche: { route: 'suche', title: 'Suche', heading: '🔍 Suche', back: '← Zurück zur Auswahl', welcome: 'Was möchtest du finden?' },
}
