# Home Workout

Private Web-App (PWA) zum Planen und Durchführen von Home-Workouts. Deutsch, ohne Backend, ohne Konto. Alle Daten bleiben lokal im Browser.

## Funktionen

- **Geräteprofil:** Kettlebell, Theraband-Loop-Bänder, Deuserband, Stuhl/Bank, Faszienrolle (wird gespeichert). Bei Kettlebells trägst du Gewichte und Anzahl ein (z. B. 12 kg × 2, 16 kg × 1). Übungen mit zwei Kettlebells erscheinen nur bei mindestens zwei gleich schweren, und pro Übung wird ein passendes Gewicht vorgeschlagen.
- **Generator:** Geräte pro Einheit wählbar (aus deinem Profil), Dauer (10 bis 60 Min; die Intensität ergibt sich daraus: mehr Zeit = mehr Sätze und Übungen), Schwerpunkt (Ganzkörper, Oberkörper, Push, Pull, Unterkörper, Core, Pilates, Mobility/Dehnen), Ablauf (Zirkel oder satzweise)
- **Sätze, Arbeit, Pause:** automatisch (40 s Arbeit, 20 s Pause, Sätze nach Dauer) oder global als eigene Werte; im Plan lassen sich alle Trainingsübungen gemeinsam oder jede Übung einzeln anpassen
- **Pilates:** die 34 klassischen Matten-Übungen, im Plan in der traditionellen Reihenfolge
- **Planer:** Basis (Dauer, Schwerpunkt) sofort sichtbar, weitere Einstellungen (Geräte, Ablauf, Zeiten, Filter) eingeklappt; feste Aktionsleiste unten
- **Dauer oder Wiederholungen je Übung:** im Plan-Editor pro Übung umschaltbar. Bei Wiederholungen zeigt der Timer die Anzahl groß an und wartet auf „Erledigt“; danach läuft die Pause wie gewohnt. Für die Gesamtzeit werden ca. 3 s je Wiederholung geschätzt
- **Plan-Editor:** kompakte Übungskarten, zum Bearbeiten antippen (Sätze/Arbeit/Pause, Hoch/Runter, Tauschen, Entfernen); Übungen per Mehrfachauswahl hinzufügen (mehrere antippen, einmal bestätigen); leere Einheit von Hand befüllen
- **Vorlagen:** gespeicherte Einheiten erneut starten, bearbeiten, kopieren
- **Filter „geprüft“:** im Generator, in der Übungsauswahl und in der Übungsübersicht
- **Filter nach Gerät:** in der Übungsauswahl und in der Übungsübersicht
- **Favoriten:** Übungen mit dem Stern markieren (Übungsübersicht, Plan-Editor); Filter „Nur Favoriten“ in Übungsübersicht, Übungsauswahl und Generator. Die Favoriten liegen nur lokal im Browser und sind Teil von Export/Import
- **Timer:** Vollbild mit Arbeits- und Pausenintervallen, Signaltöne, Vibration, Bildschirm bleibt an, Seitenwechsel-Hinweis bei einseitigen Übungen
- **Verlauf:** durchgeführte Einheiten mit Dauer, Anstrengung und Notiz, Wochenstatistik
- **Export und Import** als JSON (Übertragung zwischen Laptop und Smartphone, Backup)
- **Offline-fähig** und auf dem Homescreen installierbar

Geplant: mehrteilige Workout-Serien, eigene Übungen, Fortschrittsauswertung je Übung.

## Übungen als „geprüft“ markieren

Jede Übung in `exercises.js` beginnt mit dem Prüf-Flag als erstem Argument: `true` = geprüft, `false` = ungeprüft. Zum Markieren änderst du nur dieses Wort am Zeilenanfang:

```js
x(true,  'liegestuetze', 'Liegestütze', 'ok core push', '', 2, 12, …),
x(false, 'knie-liegestuetze', 'Knie-Liegestütze', 'ok push', '', 1, 10, …),
```

Danach `CACHE` in `sw.js` hochzählen, committen und pushen.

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
