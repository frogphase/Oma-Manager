// Helfer, die man mit Punkten kauft.
// perClick: Punkte pro Klick · perSecond: Punkte pro Sekunde von allein
// Jeder weitere Kauf wird etwas teurer (growth).
export const helpers = [
  { id: 'finger', icon: '👆', name: 'Starker Finger', perClick: 1, basePrice: 20, growth: 1.5 },
  { id: 'helfer', icon: '🧤', name: 'Helfer-Hand', perSecond: 1, basePrice: 15, growth: 1.15 },
  { id: 'biene', icon: '🐝', name: 'Fleißige Biene', perSecond: 5, basePrice: 120, growth: 1.15 },
  { id: 'maschine', icon: '⚙️', name: 'Klick-Maschine', perSecond: 25, basePrice: 1200, growth: 1.15 },
  { id: 'kuchen', icon: '🥧', name: 'Kuchenstand', perSecond: 130, basePrice: 14000, growth: 1.15 },
  { id: 'traktor', icon: '🚜', name: 'Traktor', perSecond: 700, basePrice: 180000, growth: 1.15 },
  { id: 'gewaechshaus', icon: '🏡', name: 'Gewächshaus', perSecond: 4000, basePrice: 2.5e6, growth: 1.15 },
  { id: 'markt', icon: '🎪', name: 'Wochenmarkt', perSecond: 24000, basePrice: 4e7, growth: 1.15 },
  { id: 'regenbogen', icon: '🌈', name: 'Regenbogen', perSecond: 150000, basePrice: 7e8, growth: 1.15 },
]

// Ab diesen Stückzahlen verdoppelt sich, was ein Helfer bringt
export const MILESTONES = [25, 50, 100, 150, 200, 250, 300]

export const milestoneFactor = (count) => 2 ** MILESTONES.filter((m) => count >= m).length
export const nextMilestone = (count) => MILESTONES.find((m) => count < m) ?? null

// Preis für die nächsten `amount` Stück
export function priceOf(helper, owned, amount = 1, discount = 1) {
  let sum = 0
  for (let k = 0; k < amount; k++) {
    sum += Math.ceil(helper.basePrice * helper.growth ** (owned + k) * discount)
  }
  return sum
}
