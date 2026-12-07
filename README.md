# Home Workout

Private Web-App (PWA) zum Planen und Durchführen von Home-Workouts. Deutsch, ohne Backend, ohne Konto. Alle Daten bleiben lokal im Browser.

## Funktionen

- **Geräteprofil:** Yogamatte, Kettlebell, Theraband, Stuhl/Bank, Faszienrolle (wird gespeichert). Bei Kettlebells trägst du Gewichte und Anzahl ein (z. B. 12 kg × 2, 16 kg × 1). Übungen mit zwei Kettlebells erscheinen nur bei mindestens zwei gleich schweren, und pro Übung wird ein passendes Gewicht vorgeschlagen.
- **Generator:** Dauer (10 bis 60 Min), Intensität, Schwerpunkt (Ganzkörper, Oberkörper, Push, Pull, Unterkörper, Core, Cardio/HIIT, Pilates, Mobility/Dehnen), Ablauf (Zirkel oder satzweise), optional Aufwärmen und Cool-down
- **Sätze, Arbeit, Pause:** automatisch aus Intensität und Schwerpunkt oder global als eigene Werte; im Plan lassen sich alle Trainingsübungen gemeinsam oder jede Übung einzeln anpassen
- **Pilates:** die 34 klassischen Matten-Übungen, im Plan in der traditionellen Reihenfolge
- **Plan-Editor:** Übungen verschieben, austauschen, entfernen, hinzufügen; leere Einheit von Hand befüllen
- **Filter „geprüft“:** im Generator, in der Übungsauswahl und in der Übungsübersicht
- **Timer:** Vollbild mit Arbeits- und Pausenintervallen, Signaltöne, Vibration, Bildschirm bleibt an, Seitenwechsel-Hinweis bei einseitigen Übungen
- **Verlauf:** durchgeführte Einheiten mit Dauer, Anstrengung und Notiz, Wochenstatistik
- **Export und Import** als JSON (Übertragung zwischen Laptop und Smartphone, Backup)
- **Offline-fähig** und auf dem Homescreen installierbar

Geplant: mehrteilige Workout-Serien, eigene Übungen, Fortschrittsauswertung je Übung.

## Übungen als „geprüft“ markieren

Jede Übung in `exercises.js` hat das Attribut `geprueft` (Standard `false`). Um eine Übung als geprüft zu markieren, ergänze `geprueft: true` im letzten Argument der Übung:

```js
x('kniebeugen', 'Kniebeugen', 'uk', '', 1, 15, 'Oberschenkel, Gesäß', 'Beschreibung …', { g: 'squat', geprueft: true }),
```

Hat die Übung noch kein Optionen-Objekt, hänge `, { geprueft: true }` vor die schließende Klammer. Danach `CACHE` in `sw.js` hochzählen, committen und pushen.

## Lokal ausprobieren

Die App braucht keinen Build. Für Service Worker und Installation muss sie über HTTP laufen:

```
python -m http.server 8000
```

Danach `http://localhost:8000` öffnen.

## Veröffentlichen mit GitHub Pages

1. Repository auf GitHub öffnen: **Settings → Pages**.
2. Unter **Build and deployment** die Quelle **Deploy from a branch** wählen, Branch `main`, Ordner `/ (root)`.
3. Nach einer Minute ist die App unter `https://<benutzername>.github.io/home-workout/` erreichbar.

Auf dem Smartphone die Adresse im Browser öffnen und „Zum Startbildschirm hinzufügen“ wählen.

## Daten

- Speicherort: `localStorage` des Browsers (Schlüssel `homeworkout.v1`). Jedes Gerät und jeder Browser hat seine eigenen Daten.
- Übertragen: Profil → Export (JSON) auf einem Gerät, dort Import auf dem anderen.
- Hinweis: Wer Browserdaten löscht, verliert die lokalen Daten. Deshalb ab und zu exportieren.

## Aufbau

| Datei | Inhalt |
|---|---|
| `index.html` | Seitenrahmen |
| `styles.css` | Layout (hell und dunkel, Smartphone und Desktop) |
| `exercises.js` | Geräte, Schwerpunkte, Übungsbestand (inkl. Attribut `geprueft`) |
| `app.js` | Generator, Editor, Timer, Verlauf, Speicherung, Export/Import |
| `sw.js` | Service Worker (Offline) |
| `manifest.webmanifest`, `icon.svg`, `icons/` | Installation als App |

Beim Ändern von Dateien in `sw.js` die Konstante `CACHE` hochzählen, damit installierte Apps die neue Version laden.
