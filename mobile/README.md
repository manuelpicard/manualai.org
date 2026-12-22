# mobile/ – die zehn Apps als Handy-Apps

Jede App unter `apps/` lässt sich aus dem Browser auf dem Handy installieren und startet danach auch ohne Netz.
Die `index.html` bleibt in sich geschlossen: Fehlen die Zusatzdateien, läuft sie unverändert weiter.

| Datei | Zweck |
|---|---|
| `apps.json` | Namen, Kurznamen, Paketnamen, Farben, Kurztexte (DE/EN), Unterseiten für den Offline-Betrieb |
| `icons/*.svg` | Zeichnungen der App-Symbole |
| `head.html` | Block für den `<head>` jeder App: Manifest, Offline-Betrieb, Installieren-Leiste |
| `sw.js` | Vorlage für den Offline-Betrieb (Service Worker) |
| `build.mjs` | schreibt daraus die Dateien in `apps/<ordner>/` |
| `check-live.mjs` | vergleicht app.manualai.org mit dem Repo |
| `android/` | Android-Projekt, baut aus `apps.json` zehn Apps |

## Wenn du eine App änderst

- Der Block zwischen `handy-app:start` und `handy-app:end` muss im `<head>` bleiben.
- Ist er bei einem Umbau verloren gegangen oder meldet `apps/test/handy-apps.test.mjs` einen Unterschied:

```bash
node mobile/build.mjs           # Manifest, Offline-Datei, Block im <head>
node mobile/build.mjs --icons   # zusätzlich die PNG-Symbole, braucht Playwright mit Chromium
```

- Beim Veröffentlichen wird nichts gebaut. Die erzeugten Dateien liegen im Repo.
- Eine neue Unterseite einer App kommt in `apps.json` unter `offline`.
- Der Paketname (`package`) darf nach der ersten Veröffentlichung bei Google Play nie mehr geändert werden.

## So verhält sich die Leiste

- Android (Chrome): erscheint kurz nach dem Öffnen, sobald der Browser die Installation anbietet. Nie mitten im Spiel.
- iPhone und iPad: erklärt „Teilen“ und „Zum Home-Bildschirm“.
- Antippen neben der Leiste blendet sie für diesen Besuch aus, das Kreuz für immer.
- In der installierten App und am Computer erscheint sie nicht.

## Android-Pakete

Der Workflow „Android-Pakete“ (`.github/workflows/android.yml`) läuft von Hand oder bei Änderungen an `mobile/android/`. Er baut zehn Testpakete (APK) und zehn Store-Pakete (AAB), startet zwei Apps im Emulator und legt alles als „android-pakete“ zum Herunterladen ab.

- Ohne Schlüssel sind die Store-Pakete unsigniert. Schlüssel kommen nie ins Repo.
- Testpakete zeigen oben eine Adressleiste, weil ihr Schlüssel nicht zu app.manualai.org gehört. Das ändert sich mit der Play-Signatur.

Entscheidungen, Store-Regeln und Kosten: [`docs/ai-context/handy-apps/2026-12-22-handy-apps.md`](../docs/ai-context/handy-apps/2026-12-22-handy-apps.md).
