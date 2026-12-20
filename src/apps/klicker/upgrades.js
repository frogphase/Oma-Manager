// Upgrades für den Klicker.
// perClick: zusätzliche Punkte pro Klick · perSecond: automatische Punkte pro Sekunde
// Jeder weitere Kauf desselben Upgrades wird etwas teurer (growth).
export const upgrades = [
  {
    id: 'finger',
    icon: '👆',
    name: 'Starker Finger',
    description: '+1 Punkt pro Klick',
    perClick: 1,
    basePrice: 20,
    growth: 1.5,
  },
  {
    id: 'helfer',
    icon: '🧤',
    name: 'Helfer-Hand',
    description: 'Klickt von allein: +1 Punkt pro Sekunde',
    perSecond: 1,
    basePrice: 15,
    growth: 1.15,
  },
  {
    id: 'biene',
    icon: '🐝',
    name: 'Fleißige Biene',
    description: '+5 Punkte pro Sekunde',
    perSecond: 5,
    basePrice: 100,
    growth: 1.15,
  },
  {
    id: 'maschine',
    icon: '⚙️',
    name: 'Klick-Maschine',
    description: '+25 Punkte pro Sekunde',
    perSecond: 25,
    basePrice: 600,
    growth: 1.15,
  },
]

export function priceOf(upgrade, owned) {
  return Math.ceil(upgrade.basePrice * Math.pow(upgrade.growth, owned))
}
