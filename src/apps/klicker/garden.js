// Pflanze, die mit den Punkten der laufenden Jahreszeit wächst
export const stages = [
  { from: 0, icon: '🌱', name: 'Keimling' },
  { from: 200, icon: '🌿', name: 'Pflänzchen' },
  { from: 5000, icon: '🌷', name: 'Tulpe' },
  { from: 150000, icon: '🌹', name: 'Rose' },
  { from: 5e6, icon: '🌻', name: 'Sonnenblume' },
  { from: 1e9, icon: '🌸', name: 'Blütenmeer' },
  { from: 1e12, icon: '🌳', name: 'Alter Baum' },
]

export function stageIndex(earned) {
  let index = 0
  stages.forEach((s, i) => { if (earned >= s.from) index = i })
  return index
}

export const seasons = [
  { id: 'fruehling', icon: '🌷', name: 'Frühling' },
  { id: 'sommer', icon: '☀️', name: 'Sommer' },
  { id: 'herbst', icon: '🍂', name: 'Herbst' },
  { id: 'winter', icon: '❄️', name: 'Winter' },
]

export const seasonOf = (count) => seasons[count % seasons.length]
export const SEED_BONUS = 0.1 // jeder Samen: +10 % auf alles
const SEED_BASE = 5e7

// Samen für die in dieser Jahreszeit verdienten Punkte
export const seedsFor = (earned) => Math.floor(Math.cbrt(earned / SEED_BASE) + 1e-9)
export const earnedForSeeds = (seeds) => SEED_BASE * seeds ** 3
