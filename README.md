# 🌻 Oma-Manager

Eine Sammlung kleiner, seniorenfreundlicher Anwendungen für Oma – gebündelt unter „Omas Ecke“.

**Live:** https://frogphase.github.io/Oma-Manager/

## Anwendungen

| App | Beschreibung | Status |
|-----|--------------|--------|
| 🃏 Memory | Paare finden, große Karten, kein Zeitdruck, keine Punkte | ✅ v0.1 |
| 🔢 Sudoku | 9×9 in drei Schwierigkeitsgraden, immer ohne Raten lösbar · große Zahlentasten · Tipp-Knopf · doppelte Zahlen werden rot, nach drei Fehlern ist Schluss | ✅ v0.2 |
| ⭐ Klicker | Pflanze anklicken und wachsen lassen · Helfer · Fähigkeitenbaum · Erfolge · Jahreszeiten · Schmetterlinge · Spielstand bleibt gespeichert | 💤 v0.2, ausgeblendet (`hidden: true` in `src/apps.js`) |
| 📖 Lexikon | Suchwort eingeben, Einleitung aus der deutschen Wikipedia groß lesen, weitere Abschnitte aufklappen | ✅ v0.2, unter `#/suche` |
| 📜 Gedichte & Lieder | Gedichte (Wikisource) und Volks-, Kinder-, Weihnachtslieder (Wikipedia) im Wortlaut suchen und lesen, Schriftgröße einstellbar | ✅ v0.1, unter `#/suche` |

## Gestaltungsprinzipien

- **Groß & klar:** große Schrift, große Klickflächen, hoher Kontrast
- **Kein Stress:** keine Timer, keine Punkte, keine Fehlermeldungen (Ausnahme: Fehlerzähler im Sudoku)
- **Ein Klick zurück:** von jeder App führt ein großer Button zu ihrer Übersicht
- Ziel-Gerät: PC/Laptop, auch mit hoher Anzeigenskalierung (geprüft bis 200 % bei Full HD)

## Aufbau des Klickers

Die Spiellogik liegt ohne Oberfläche in `src/apps/klicker/engine.js`. Preise, Fähigkeiten, Erfolge und
Jahreszeiten stehen als einfache Listen in `helpers.js`, `skills.js`, `achievements.js` und `garden.js`.

- Erfolge bringen Sterne ⭐, mit Sternen lernt man Fähigkeiten.
- Eine neue Jahreszeit setzt Punkte und Helfer zurück und bringt dafür dauerhaft wirkende Samen 🌰.

## Zwei getrennte Übersichten

- `#/` „Omas Ecke“ mit den Spielen
- `#/suche` „Suche“ mit Lexikon und Gedichten & Liedern

Die beiden verlinken bewusst nicht aufeinander, damit Oma über ihr Lesezeichen nicht auf der anderen Seite landet.
Welche Kachel wo erscheint, steuert `area` in `src/apps.js`. Die alte Adresse `#/nachschlagen` leitet ins Lexikon weiter.

## Suche: Quellen und Lizenzen

Lexikon und Gedichte fragen direkt aus dem Browser die öffentlichen Schnittstellen von Wikipedia und Wikisource ab,
ohne eigenen Server. Neuere Liedtexte sind urheberrechtlich geschützt und deshalb nicht enthalten.
Die Texte stehen unter CC BY-SA 4.0. Deshalb müssen unter jedem Artikel Quelle, Autoren, Lizenz und der Hinweis
auf Kürzungen stehen bleiben, ebenso Urheber und Lizenz an jedem Bild. Das Wikipedia-Logo wird nicht verwendet.

## Entwicklung

```bash
npm install
npm run dev      # lokaler Entwicklungsserver
npm run build    # Produktions-Build nach dist/
```

Stack: Vue 3 + Vite + Vue Router (Hash-Routing für GitHub Pages).

## Neue App hinzufügen

1. Komponente anlegen unter `src/apps/<name>/`
2. Eintrag in `src/apps.js` ergänzen (id, Bereich, Titel, Icon, Beschreibung, Komponente)

Route und Kachel auf der Startseite entstehen automatisch.

## Deployment

Jeder Push auf `main` baut die Seite und veröffentlicht sie über GitHub Actions auf GitHub Pages.
Einmalig nötig: unter *Settings → Pages → Source* „GitHub Actions“ auswählen.
