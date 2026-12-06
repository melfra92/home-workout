# Projektkontext: Home Workout

Private PWA zum Erstellen und Durchführen von Home-Workouts. Nur Eigennutzung.

## Entscheidungen
- Sprache der Oberfläche und der Inhalte: Deutsch
- Kein Backend, keine Accounts. Speicherung lokal (localStorage), Übertragung per JSON-Export und -Import
- Reines HTML, CSS und JavaScript ohne Build-Schritt und ohne externe Abhängigkeiten
- Hosting: GitHub Pages aus dem Branch `main` (Wurzelordner). Alle Pfade relativ halten
- Übungen nur als Text (keine Bilder oder Videos)
- Generator ist regelbasiert (kein KI-Aufruf). Pläne bleiben manuell editierbar

## Konventionen
- Neue Übungen in `exercises.js` über die Hilfsfunktion `x(...)` ergänzen. Gerätevoraussetzungen sind hart (`equip`)
- Zeit im Timer immer aus Zeitstempeln berechnen, nicht durch Hochzählen (Browser drosseln Hintergrund-Timer)
- Nutzereingaben beim Rendern mit `esc()` maskieren
- Bei Änderungen an ausgelieferten Dateien `CACHE` in `sw.js` hochzählen
- Datenformat-Änderungen: `version` im Speicherobjekt erhöhen und Migration in `load()` ergänzen

## Etappen
1. Geräteprofil, Übungsbestand, Generator, Timer, Verlauf, Export/Import (erledigt)
2. Fortschrittsauswertung je Übung (Gewichte, Wiederholungen), Eigene Übungen
3. Mehrteilige Workout-Serien (z. B. 4 Wochen mit Progression)
4. Feinschliff (Sprachansagen, Erinnerungen, weitere Übungen)

## Tests
Kein Test-Framework. Manuell im Browser prüfen oder mit Playwright gegen `python -m http.server`.
