# Projektkontext: Home Workout

Private PWA zum Erstellen und Durchführen von Home-Workouts. Nur Eigennutzung.

## Entscheidungen
- Sprache der Oberfläche und der Inhalte: Deutsch
- Kein Backend, keine Accounts. Speicherung lokal (localStorage), Übertragung per JSON-Export und -Import
- Reines HTML, CSS und JavaScript ohne Build-Schritt und ohne externe Abhängigkeiten
- Hosting: GitHub Pages aus dem Branch `main` (Wurzelordner). Alle Pfade relativ halten
- Übungen nur als Text (keine Bilder oder Videos)
- Geräte: Kettlebell (mit Gewichten und Anzahl), Theraband-Loop-Bänder (`loopband`), Deuserband (`deuserband`), Stuhl/Bank, Faszienrolle. Kurzhanteln, Klimmzugstange, Springseil und Yogamatte wurden bewusst gestrichen (jede Übung geht mit oder ohne Matte)
- Push/Pull umfasst auch Unterkörper und Core: Push = Druck- und Kniebeuge-Muster, Stützen, Sprünge (z. B. Kniebeugen, Liegestütze, Plank); Pull = Zug- und Hüftbeuge-Muster (z. B. Kreuzheben, Rudern, Brücken, Crunches)
- Es gibt bewusst keine Abschnitte für Aufwärmen oder Cool-down. Ein Plan besteht nur aus Trainingsübungen; Mobility ist ein eigener Schwerpunkt
- Schwerpunkte: Ganzkörper, Oberkörper, Push, Pull, Unterkörper, Core, Pilates, Mobility/Dehnen
- Pilates: 34 klassische Matten-Übungen (Reihenfolge `ord`), Beschreibungen sind eigene Kurzfassungen, keine Textkopien der Quelle (fitbook.de)
- Jede Übung beginnt mit dem Prüf-Flag als erstem Argument von `x(true|false, id, …)` (true = inhaltlich geprüft). Der Nutzer setzt das Flag selbst. Filter im Generator, in der Übungsauswahl und in der Übersicht
- Generator ist regelbasiert (kein KI-Aufruf). Pläne bleiben manuell editierbar

## Konventionen
- Neue Übungen in `exercises.js` über die Hilfsfunktion `x(...)` ergänzen (erstes Argument: Prüf-Flag, neue Übungen mit `false`). Gerätevoraussetzungen sind hart (`equip`); `'a|b'` heißt „a oder b“. Kettlebell-Übungen mit zwei Geräten: `kb: 2`; Gewichtsvorschlag über `load` (`l`/`m`/`h`)
- Zeit im Timer immer aus Zeitstempeln berechnen, nicht durch Hochzählen (Browser drosseln Hintergrund-Timer)
- Nutzereingaben beim Rendern mit `esc()` maskieren
- Bei Änderungen an ausgelieferten Dateien `CACHE` in `sw.js` hochzählen
- Datenformat-Änderungen: `version` im Speicherobjekt erhöhen und Migration in `load()` ergänzen

## Etappen
1. Geräteprofil, Übungsbestand, Generator, Timer, Verlauf, Export/Import (erledigt)
1b. Feintuning: Push/Pull/Pilates, globale Satz-/Zeitwerte, Kettlebell-Gewichte, Geprüft-Flag (erledigt)
2. Fortschrittsauswertung je Übung (Gewichte, Wiederholungen), Eigene Übungen
3. Mehrteilige Workout-Serien (z. B. 4 Wochen mit Progression)
4. Feinschliff (Sprachansagen, Erinnerungen, weitere Übungen)

## Tests
Kein Test-Framework. Manuell im Browser prüfen oder mit Playwright gegen `python -m http.server`.
