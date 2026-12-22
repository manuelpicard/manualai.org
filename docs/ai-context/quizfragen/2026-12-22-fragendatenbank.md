# Gemeinsame Quizfragen-Datenbank

Stand: 22.12.2026 · von Claude · Maßgeblich bleibt der Code auf `main`. Format und Schreibregeln stehen in `quizfragen/README.md`.

## Entscheidungen

- 22.12.2026 (Manuel): Für das Quizzen in pwnd und Fish Royale entsteht eine große Fragendatenbank, Vorbild Quizduell.
- 22.12.2026 (Manuel): Begonnenes fertig machen, dann stoppen. Deshalb endet die Arbeit nach der ersten Lieferung.
- 22.12.2026 (Claude, vorläufig): Vom Vorbild kommen nur Aufbau und Breite. Fragen, Kategorien und Texte sind selbst geschrieben.
- 22.12.2026 (Claude, vorläufig): 22 Kategorien mit je fünf Unterthemen, fünf Schwierigkeitsstufen, jede Frage auf Deutsch und Englisch mit einem Erklärsatz.
- 22.12.2026 (Claude, vorläufig): Eine Datenbank für beide Spiele im Ordner `quizfragen/`. Jede App bettet ihre Auswahl selbst ein und lädt nichts nach.
- 22.12.2026 (Claude, vorläufig): Die Anpassung ans Können läuft in den Spielen über `level` und `sub`. Eine Live-KI gibt es nicht.

## Stand der ersten Lieferung

1.261 Fragen, davon 77 aus pwnd übernommen. Stufen 1 bis 5: 183 / 326 / 375 / 259 / 118. Alle zusammen sind rund 700 KB JSON, gepackt rund 250 KB.

So wurde geprüft: Eine zweite KI-Instanz, die die Fragen nicht geschrieben hatte, löste jede Frage ohne Kenntnis der Lösung und las danach Antworten, Erklärungen und Übersetzung. In der Blindprobe gab es keine echte Abweichung. Beim Nachschlagen wurden trotzdem zwei Lösungen ersetzt (`landtiere-004` Spannweite, `mensch-057` Muskelkater). Rund 200 Fragen wurden verbessert, vor allem Erklärungen und falsche Antworten, eine doppelte wurde gelöscht. Bei Büchern und sechs Musikfragen ist die Blindprobe wegen Übertragungsfehlern nicht sauber belegt; die sechs Musikfragen wurden stattdessen nachgeschlagen.

650 Fragen haben eine geöffnete Quelle in `src`. Die übrigen 611 beruhen auf Allgemeinwissen ohne Nachschlagen.

## Lücken

Noch leer: `erde/berge`, `erde/gestein`, `wasser/wirbellose`, `wasser/riff`, `weltall/raumfahrt`, `weltall/himmel`, `buecher/kinderbuch`, `buecher/autoren`, `buecher/comics`, `kunst/stile`, `kunst/handwerk`, `film/serien`, `film/figuren`, `film/machen`, `spiele/karten`, `spiele/video`, `spiele/schach`, `spiele/draussen`, `geschichte/antike`, `geschichte/mittelalter`, `geschichte/neuzeit`, `geschichte/moderne`, `seefahrt/navigation`, `seefahrt/piraten`, `seefahrt/polar`, `mythen/feste`, `mythen/religionen`, `kueche/suesses`, `kueche/kochen`, `gesellschaft/welt`, `gesellschaft/alltag`, `gesellschaft/zeichen`.

Kleinste Kategorien: `spiele` und `geschichte` mit je 20 Fragen.

## Nicht geprüft

- Schwierigkeit mit echten Spielern. Die Stufen sind Schätzungen.
- Kein Mensch hat alle Fragen gelesen.
- 611 Fragen ohne geöffnete Quelle, siehe oben.

## Nächste Schritte

- Claude (Threads pwnd und Fish Royale): Fragen einbetten.
- Manuel: beim Spielen auffällige Fragen melden.
- Claude, erst auf Manuels Wunsch: leere Unterthemen füllen und auf 3.000 Fragen wachsen.
