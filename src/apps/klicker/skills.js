// Fähigkeitenbaum. Bezahlt wird mit Sternen ⭐, die es für Erfolge gibt.
// needs: alle diese Fähigkeiten müssen vorher gelernt sein
// x/y: Platz im Baum in Prozent
export const branches = [
  { id: 'klick', name: 'Klicken', x: 17 },
  { id: 'helfer', name: 'Helfer', x: 50 },
  { id: 'glueck', name: 'Glück', x: 83 },
]

export const skills = [
  { id: 'daumen', icon: '🌱', name: 'Grüner Daumen', text: 'Du bekommst überall 25 % mehr Punkte.', cost: 1, needs: [], x: 50, y: 9 },

  { id: 'haende', branch: 'klick', icon: '💪', name: 'Kräftige Hände', text: 'Jeder Klick bringt doppelt so viel.', cost: 1, needs: ['daumen'], x: 17, y: 32 },
  { id: 'treffer', branch: 'klick', icon: '🎯', name: 'Volltreffer', text: 'Jeder 20. Klick zählt zehnfach.', cost: 2, needs: ['haende'], x: 8, y: 54 },
  { id: 'teamarbeit', branch: 'klick', icon: '🤝', name: 'Teamarbeit', text: 'Die Helfer klicken mit: Jeder Klick bringt zusätzlich 3 % von dem, was sie pro Sekunde schaffen.', cost: 2, needs: ['haende'], x: 26, y: 54 },
  { id: 'schwung', branch: 'klick', icon: '🔥', name: 'Schwung', text: 'Nach je 50 Klicks bringen Klicks 15 Sekunden lang fünfmal so viel.', cost: 3, needs: ['treffer', 'teamarbeit'], x: 17, y: 75 },

  { id: 'laune', branch: 'helfer', icon: '😊', name: 'Gute Laune', text: 'Alle Helfer schaffen anderthalbmal so viel.', cost: 1, needs: ['daumen'], x: 50, y: 32 },
  { id: 'rabatt', branch: 'helfer', icon: '🏷️', name: 'Mengenrabatt', text: 'Alle Helfer kosten 15 % weniger.', cost: 2, needs: ['laune'], x: 41, y: 54 },
  { id: 'nachtschicht', branch: 'helfer', icon: '🌙', name: 'Nachtschicht', text: 'Wenn du weg bist, schaffen die Helfer doppelt so viel wie sonst und arbeiten bis zu 16 statt 8 Stunden weiter.', cost: 2, needs: ['laune'], x: 59, y: 54 },
  { id: 'team', branch: 'helfer', icon: '🎻', name: 'Eingespieltes Team', text: 'Für jede Helferart, die du hast, schaffen alle Helfer 10 % mehr.', cost: 3, needs: ['rabatt', 'nachtschicht'], x: 50, y: 75 },

  { id: 'kleeblatt', branch: 'glueck', icon: '🍀', name: 'Kleeblatt', text: 'Schmetterlinge kommen deutlich öfter vorbei.', cost: 1, needs: ['daumen'], x: 83, y: 32 },
  { id: 'bluete', branch: 'glueck', icon: '🌺', name: 'Süße Blüten', text: 'Schmetterlinge bringen doppelt so viel mit.', cost: 2, needs: ['kleeblatt'], x: 74, y: 54 },
  { id: 'ruhe', branch: 'glueck', icon: '🪑', name: 'Ruhe im Garten', text: 'Schmetterlinge bleiben mehr als doppelt so lange sitzen.', cost: 2, needs: ['kleeblatt'], x: 92, y: 54 },
  { id: 'fest', branch: 'glueck', icon: '🎉', name: 'Schmetterlingsfest', text: 'Jeder Schmetterling bringt Punkte und Sonnenschein zugleich.', cost: 3, needs: ['bluete', 'ruhe'], x: 83, y: 75 },

  { id: 'paradies', icon: '👑', name: 'Paradiesgarten', text: 'Du bekommst überall doppelt so viele Punkte. Die Krönung!', cost: 4, needs: ['schwung', 'team', 'fest'], x: 50, y: 93 },
]

export const skillById = Object.fromEntries(skills.map((s) => [s.id, s]))
