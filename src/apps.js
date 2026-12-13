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
]
