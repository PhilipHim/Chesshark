# Chesshark

Schachpartien von chess.com kostenlos analysieren, Puzzles lösen und Eröffnungen lernen. Läuft als Web-App im Browser und lässt sich auf dem iPhone über „Zum Home-Bildschirm“ wie eine App installieren.

- **Analyse:** Stockfish 19 (WASM) läuft direkt im Browser. Jeder Zug wird eingestuft (Brillant bis Patzer), dazu Genauigkeit und Bewertungskurve.
- **Erklärungen:** Gemini schreibt auf Deutsch, warum ein Zug gut oder schlecht war (`/api/explain`).
- **Puzzles:** 7.500 Aufgaben aus der Lichess-Datenbank (CC0), eigene Wertung, Level-Weg, tägliches chess.com-Puzzle und Training aus den eigenen Fehlern.
- **Lernen:** Londoner System, Caro-Kann und weitere Eröffnungen zum Ansehen und Üben, dazu Lektionen fürs Mittel- und Endspiel.

## Entwicklung

```bash
npm install
cp .env.example .env.local   # GEMINI_API_KEY eintragen
npm run dev
```

- `npm run check-content` prüft alle Eröffnungsvarianten und Übungen mit Stockfish.
- `npm run build:puzzles` baut die Puzzle-Dateien in `public/puzzles/` neu (braucht `zstd`).

Alle Daten (Partien, Analysen, Puzzle-Fortschritt) liegen lokal im Browser (IndexedDB).
