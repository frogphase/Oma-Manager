// Erfolge. Jeder bringt einen Stern ⭐ für den Fähigkeitenbaum.
// value(state) liefert den Fortschritt, bei goal ist der Erfolg geschafft.
import { helpers } from './helpers.js'
import { skills, branches } from './skills.js'
import { stages } from './garden.js'

const autoHelpers = helpers.filter((h) => h.perSecond)
const total = (s) => helpers.reduce((sum, h) => sum + s.owned[h.id], 0)
const kinds = (s) => autoHelpers.filter((h) => s.owned[h.id] > 0).length
const most = (s) => Math.max(...autoHelpers.map((h) => s.owned[h.id]))
const fullBranches = (s) =>
  branches.filter((b) => skills.every((k) => k.branch !== b.id || s.skills.includes(k.id))).length

export const groups = [
  {
    name: 'Klicken',
    items: [
      { id: 'klick1', icon: '👋', name: 'Hallo, Garten!', text: 'Einmal klicken', value: (s) => s.clicks, goal: 1 },
      { id: 'klick2', icon: '☝️', name: 'Warm geklickt', text: '100-mal klicken', value: (s) => s.clicks, goal: 100 },
      { id: 'klick3', icon: '🖱️', name: 'Mausheldin', text: '1.000-mal klicken', value: (s) => s.clicks, goal: 1000 },
      { id: 'klick4', icon: '🏅', name: 'Goldenes Händchen', text: '5.000-mal klicken', value: (s) => s.clicks, goal: 5000 },
    ],
  },
  {
    name: 'Punkte',
    items: [
      { id: 'punkte1', icon: '🪙', name: 'Erstes Taschengeld', text: '1.000 Punkte sammeln', value: (s) => s.totalEarned, goal: 1e3 },
      { id: 'punkte2', icon: '🐷', name: 'Sparschwein', text: '100.000 Punkte sammeln', value: (s) => s.totalEarned, goal: 1e5 },
      { id: 'punkte3', icon: '💰', name: 'Millionärin', text: '10 Millionen Punkte sammeln', value: (s) => s.totalEarned, goal: 1e7 },
      { id: 'punkte4', icon: '🏦', name: 'Eigene Bank', text: '1 Milliarde Punkte sammeln', value: (s) => s.totalEarned, goal: 1e9 },
      { id: 'punkte5', icon: '💎', name: 'Schatzkammer', text: '500 Milliarden Punkte sammeln', value: (s) => s.totalEarned, goal: 5e11 },
      { id: 'punkte6', icon: '🚀', name: 'Bis zu den Sternen', text: '100 Billionen Punkte sammeln', value: (s) => s.totalEarned, goal: 1e14 },
    ],
  },
  {
    name: 'Helfer',
    items: [
      { id: 'helfer1', icon: '🤗', name: 'Nicht mehr allein', text: 'Den ersten Helfer holen', value: total, goal: 1 },
      { id: 'helfer2', icon: '👨‍👩‍👧', name: 'Kleine Truppe', text: '25 Helfer auf einmal haben', value: total, goal: 25 },
      { id: 'helfer3', icon: '🏘️', name: 'Ganze Nachbarschaft', text: '100 Helfer auf einmal haben', value: total, goal: 100 },
      { id: 'helfer4', icon: '🏙️', name: 'Das halbe Dorf', text: '250 Helfer auf einmal haben', value: total, goal: 250 },
      { id: 'helfer5', icon: '🎎', name: 'Volksfest', text: '500 Helfer auf einmal haben', value: total, goal: 500 },
      { id: 'arten', icon: '🧺', name: 'Bunte Mischung', text: 'Alle acht Helferarten haben', value: kinds, goal: autoHelpers.length },
      { id: 'sorte1', icon: '🐝', name: 'Eingespielt', text: '25 Stück von einer Art haben', value: most, goal: 25 },
      { id: 'sorte2', icon: '🎖️', name: 'Meisterschaft', text: '100 Stück von einer Art haben', value: most, goal: 100 },
    ],
  },
  {
    name: 'Garten',
    items: [
      { id: 'blume1', icon: '🌻', name: 'Sonnenblume!', text: 'Die Pflanze zur Sonnenblume wachsen lassen', value: (s) => s.bestStage, goal: 4 },
      { id: 'blume2', icon: '🌳', name: 'Tief verwurzelt', text: 'Den alten Baum erreichen', value: (s) => s.bestStage, goal: stages.length - 1 },
      { id: 'falter1', icon: '🦋', name: 'Zarter Besuch', text: 'Einen Schmetterling begrüßen', value: (s) => s.butterflies, goal: 1 },
      { id: 'falter2', icon: '🌼', name: 'Schmetterlingswiese', text: '10 Schmetterlinge begrüßen', value: (s) => s.butterflies, goal: 10 },
      { id: 'falter3', icon: '💐', name: 'Freundin der Falter', text: '50 Schmetterlinge begrüßen', value: (s) => s.butterflies, goal: 50 },
      { id: 'jahr1', icon: '🍂', name: 'Neue Jahreszeit', text: 'Zum ersten Mal die Jahreszeit wechseln', value: (s) => s.season, goal: 1 },
      { id: 'jahr2', icon: '📅', name: 'Einmal rundherum', text: 'Alle vier Jahreszeiten erleben', value: (s) => s.season, goal: 4 },
      { id: 'jahr3', icon: '🎂', name: 'Zwei volle Jahre', text: 'Achtmal die Jahreszeit wechseln', value: (s) => s.season, goal: 8 },
      { id: 'samen', icon: '🌰', name: 'Samentütchen', text: '25 Samen besitzen', value: (s) => s.seeds, goal: 25 },
    ],
  },
  {
    name: 'Können',
    items: [
      { id: 'koennen1', icon: '🎓', name: 'Wieder was gelernt', text: 'Die erste Fähigkeit lernen', value: (s) => s.skills.length, goal: 1 },
      { id: 'koennen2', icon: '📚', name: 'Vom Fach', text: 'Einen Ast ganz auslernen', value: fullBranches, goal: 1 },
      { id: 'koennen3', icon: '🧠', name: 'Alles gelernt', text: 'Alle Fähigkeiten lernen', value: (s) => s.skills.length, goal: skills.length },
      { id: 'schwung', icon: '🔥', name: 'In Schwung', text: 'Zehnmal richtig in Schwung kommen', value: (s) => s.rushes, goal: 10 },
    ],
  },
  {
    name: 'Besonderes',
    items: [
      { id: 'zurueck', icon: '🏠', name: 'Schön, dass du da bist', text: 'Nach einer Pause wiederkommen', value: (s) => s.returns, goal: 1 },
      { id: 'abend', icon: '🌙', name: 'Nachteule', text: 'Nach 21 Uhr im Garten sein', value: (s) => Number(s.evening), goal: 1 },
      { id: 'morgen', icon: '🐓', name: 'Mit den Hühnern', text: 'Zwischen 5 und 8 Uhr im Garten sein', value: (s) => Number(s.morning), goal: 1 },
    ],
  },
]

export const achievements = groups.flatMap((g) => g.items)
