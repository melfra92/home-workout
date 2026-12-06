# Home Workout

Private Web-App (PWA) zum Planen und Durchführen von Home-Workouts. Deutsch, ohne Backend, ohne Konto. Alle Daten bleiben lokal im Browser.

## Funktionen (Etappe 1)

- **Geräteprofil:** Yogamatte, Kettlebell, Theraband, Kurzhanteln, Klimmzugstange, Stuhl, Springseil, Faszienrolle (wird gespeichert)
- **Generator:** Dauer (10 bis 60 Min), Intensität, Schwerpunkt, Ablauf (Zirkel oder satzweise), optional Aufwärmen und Cool-down
- **Plan-Editor:** Übungen verschieben, austauschen, entfernen, hinzufügen; Sätze, Arbeits- und Pausenzeit je Übung anpassen; leere Einheit von Hand befüllen
- **Timer:** Vollbild mit Arbeits- und Pausenintervallen, Signaltöne, Vibration, Bildschirm bleibt an, Seitenwechsel-Hinweis bei einseitigen Übungen
- **Verlauf:** durchgeführte Einheiten mit Dauer, Anstrengung und Notiz, Wochenstatistik
- **Export und Import** als JSON (Übertragung zwischen Laptop und Smartphone, Backup)
- **Offline-fähig** und auf dem Homescreen installierbar

Geplant: mehrteilige Workout-Serien (Etappe 3), eigene Übungen, Fortschrittsauswertung je Übung.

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
| `exercises.js` | Geräte, Schwerpunkte, Übungsbestand |
| `app.js` | Generator, Editor, Timer, Verlauf, Speicherung, Export/Import |
| `sw.js` | Service Worker (Offline) |
| `manifest.webmanifest`, `icon.svg`, `icons/` | Installation als App |

Beim Ändern von Dateien in `sw.js` die Konstante `CACHE` hochzählen, damit installierte Apps die neue Version laden.
