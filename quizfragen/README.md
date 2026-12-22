# Quizfragen

Gemeinsame Fragendatenbank für die Quizteile von pwnd und Fish Royale. Deutsch und Englisch, breites Allgemeinwissen.

Stand 22.12.2026: 1.261 Fragen. Einige Unterthemen sind noch leer, `node quizfragen/pruefen.mjs` zeigt den Füllstand.

Die Spiele laden nichts aus diesem Ordner nach. `export.mjs` schreibt eine Auswahl in die `index.html` einer App, zum Beispiel:

```sh
node quizfragen/export.mjs --into apps/pwnd/index.html --block quiz-questions
node quizfragen/export.mjs --cats wasser,erde/wetter,mythen/meer --per 40 --out /tmp/auswahl.json
```

## Dateien

| Datei | Zweck |
|---|---|
| `kategorien.json` | 22 Kategorien mit je fünf Unterthemen (DE/EN) |
| `fragen/<kategorie>.json` | die Fragen, eine pro Zeile |
| `nummern.json` | höchste je vergebene Nummer pro Kategorie, damit keine id zweimal vergeben wird |
| `pruefen.mjs` | findet Fehler, Doppelte und auffällige Antworten |
| `aufnehmen.mjs` | nimmt neue Fragen auf und vergibt ids |
| `blind.mjs` | Gegenprobe: Fragen ohne Lösung drucken, Antworten vergleichen |
| `export.mjs` | schreibt eine Auswahl als kompaktes JSON oder direkt in eine App |

## Format

```json
{"id":"wasser-001","sub":"teich","level":2,"de":{"q":"…?","a":["richtig","falsch","falsch","falsch"],"why":"…"},"en":{"q":"…?","a":["right","wrong","wrong","wrong"],"why":"…"},"src":"https://…"}
```

- Die richtige Antwort steht immer zuerst. Gemischt wird im Spiel.
- `a[1]` bis `a[3]` stehen in beiden Sprachen in derselben Reihenfolge.
- Länge: Frage höchstens 110 Zeichen, Antwort 32, Erklärung 160.
- `level` schätzt, wie viele Erwachsene die Antwort ohne Raten wissen: 1 fast alle, 2 die meisten, 3 etwa die Hälfte, 4 etwa ein Viertel, 5 wenige.
- `src` steht nur dort, wo die Quelle für diese Frage wirklich geöffnet wurde.
- Eine id bleibt für immer bei ihrer Frage. Wird eine Frage gelöscht, bleibt die Nummer frei.

## Regeln für neue Fragen

**Richtig und eindeutig**
- Genau eine Antwort stimmt, auch für jemanden, der sich auskennt. Falsche Antworten sind wirklich falsch, nicht nur „weniger richtig“.
- Nur Tatsachen, die unstrittig und in Nachschlagewerken zu finden sind. Bei Zweifel: nachschlagen und `src` setzen, sonst weglassen.
- Verbreitete Irrtümer nie als richtig ausgeben (Goldfischgedächtnis, Chinesische Mauer vom Mond, Einstein schlecht in Mathe).
- Superlative nur mit klarem Maßstab: „nach Fläche“, „an Land“, „höchster über dem Meeresspiegel“.

**Zeitlos**
- Nichts, was in zehn Jahren anders sein kann: keine Amtsinhaber, Rekordhalter, Einwohnerzahlen, Preise, „aktuell“, „neueste“, „bisher“.
- Bei abgeschlossenen Ereignissen das Jahr oder den Anlass nennen.

**Gute falsche Antworten**
- Gleiche Art, ähnliche Länge, gleicher Satzbau wie die richtige. Sie sollen verlocken, nicht albern sein.
- Nie „alle davon“, „keine davon“ oder „A und B“, weil gemischt wird.
- Die richtige Antwort darf nicht durch Länge, Genauigkeit oder Wörter aus der Frage auffallen.

**Gut zu lesen**
- Kurze, direkte Fragen, ein Gedanke. Du-Form, wenn angesprochen wird. Keine doppelte Verneinung. „Welches davon … nicht?“ höchstens bei jeder zwanzigsten Frage.
- Abwechslung: nicht nur „Wie heißt …“. Auch warum, woran, wozu, was passiert, was gehört nicht dazu, ergänze.
- Die Erklärung bringt etwas Neues zum Weitererzählen. Sie wiederholt nicht nur die Antwort. Auch jede Nebentatsache darin muss sicher stimmen.
- Das Englische ist eine eigene, natürliche Formulierung mit demselben Inhalt. Gebräuchliche Titel und Namen je Sprache verwenden.
- Fragen müssen in beiden Sprachen funktionieren. Wortspiele, die nur in einer Sprache gehen, weglassen.
- Deutsche Rechtschreibung mit ß, Anführungszeichen „…“, englische “…” und den Apostroph ’. Zahlen: 1.000 und 1,5 auf Deutsch, 1,000 und 1.5 auf Englisch.

**Passend für alle**
- Geeignet ab etwa zehn Jahren. Kein Sex, keine Grausamkeit, keine Tagespolitik, keine Bewertung von Gruppen oder Religionen, nichts Privates über lebende Menschen.
- Keine Liedtexte, keine längeren Zitate, keine Werbung.

**Eigene Arbeit**
- Alle Fragen sind selbst geschrieben. Keine Fragen aus anderen Quiz-Apps, Büchern oder Sammlungen übernehmen oder umformulieren.

**Mischung je Paket**
- Unterthemen gleichmäßig. Stufen ungefähr 15 % / 25 % / 30 % / 20 % / 10 % von leicht nach schwer.

## Ablauf für ein neues Paket

1. Fragen als JSONL ohne id schreiben, dann `node quizfragen/aufnehmen.mjs <kategorie> <datei>`.
2. `node quizfragen/pruefen.mjs <kategorie>` und Hinweise ansehen.
3. Gegenprobe durch jemand anderen: `node quizfragen/blind.mjs fragen <kategorie>`, beantworten, `… vergleich`. Jede Abweichung klären.
4. `npm test`.
