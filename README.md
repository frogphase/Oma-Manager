# 🌻 Oma-Manager

Eine Sammlung kleiner, seniorenfreundlicher Anwendungen für Oma – gebündelt unter „Omas Ecke“.

**Live:** https://frogphase.github.io/Oma-Manager/

## Anwendungen

| App | Beschreibung | Status |
|-----|--------------|--------|
| 🃏 Memory | Paare finden, große Karten, kein Zeitdruck, keine Punkte | ✅ v0.1 |
| 🔢 Sudoku | 9×9 in drei Schwierigkeitsgraden, immer ohne Raten lösbar · große Zahlentasten · Tipp-Knopf · doppelte Zahlen werden rot, nach drei Fehlern ist Schluss | ✅ v0.2 |
| ⭐ Klicker | Großer Knopf zum Punkte-Sammeln · Helfer kaufen, die von allein klicken · Spielstand bleibt gespeichert | 💤 ausgeblendet (`hidden: true` in `src/apps.js`) |

## Gestaltungsprinzipien

- **Groß & klar:** große Schrift, große Klickflächen, hoher Kontrast
- **Kein Stress:** keine Timer, keine Punkte, keine Fehlermeldungen (Ausnahme: Fehlerzähler im Sudoku)
- **Ein Klick zurück:** von jeder App führt ein großer Button zur Übersicht
- Ziel-Gerät: PC/Laptop, auch mit hoher Anzeigenskalierung (geprüft bis 200 % bei Full HD)

## Entwicklung

```bash
npm install
npm run dev      # lokaler Entwicklungsserver
npm run build    # Produktions-Build nach dist/
```

Stack: Vue 3 + Vite + Vue Router (Hash-Routing für GitHub Pages).

## Neue App hinzufügen

1. Komponente anlegen unter `src/apps/<name>/`
2. Eintrag in `src/apps.js` ergänzen (id, Titel, Icon, Beschreibung, Komponente)

Route und Kachel auf der Startseite entstehen automatisch.

## Deployment

Jeder Push auf `main` baut die Seite und veröffentlicht sie über GitHub Actions auf GitHub Pages.
Einmalig nötig: unter *Settings → Pages → Source* „GitHub Actions“ auswählen.
