# Rift Vanguard: Umbau nach Hero Line Wars (2026-12-22)

## Entscheidungen
- 2026-12-22, Manuel: Vorlage ist die beliebteste Hero Line Wars. Nach der Auswertung ist das HLW 8.3. Alle Apps sollen Handy-Apps werden.
- Nur Spielmechaniken übernommen. Namen, Figuren, Texte, Grafik, Bahnen und alle Zahlen sind selbst gestaltet. Es wurde keine Kartendatei geöffnet.
- Vorläufig (Claude), gilt bis Manuel es ändert:
  - Erst gegen den Computer, Mehrspieler später.
  - 50 Leben je Seite statt 100 im Original, damit eine Partie 8 bis 11 Minuten dauert.
  - Kleine freie Riss-Wellen auf beiden Bahnen, immer gleich für beide Seiten. Ab Minute 10 werden sie schnell stärker, damit jede Partie endet.
  - Beide Seiten spielen im Normalfall denselben Helden. Im Original ist das der beliebteste Modus.
  - Voreinstellung ist „Leicht“.

## Was übernommen wurde
| Mechanik im Original | Bei uns |
|---|---|
| Monster für die Bahn des Gegners kaufen, jeder Kauf erhöht das Einkommen | gleich, Auszahlung alle 10 Sekunden |
| Vier Monsterstufen, der Aufstieg ist die wichtigste Entscheidung | vier Stufen mit je drei Monstern |
| Monster sind zeitweise ausverkauft | Vorrat je Monster, füllt sich nach |
| Held hält die Bahn, Laden mit Tränken, Ringen, Waffen | drei Helden, vier Ausrüstungen, Heiltrank |
| Notfallzauber räumen die Bahn, geben keine Erfahrung | Riss-Siegel, zweimal je Partie |

Eigene Ergänzung: Ein Held hält nur eine begrenzte Zahl Monster fest (Borka 8, Renko 5, Ilva 3). Der Rest läuft vorbei.

## Aufbau von `apps/riftvanguard/index.html`
- `#rift-engine`: Regeln, ohne DOM. Beide Seiten benutzen dieselben Befehle (`send`, `tierUp`, `buy`, `cast`, `seal`, `moveTo`, `focus`). Ein Mehrspieler kann hier ansetzen.
- `#rift-art`: alle Figuren als Zeichenbefehle, keine Bilddateien.
- `#rift-ui`: Texte DE/EN, Zeichnen, Ton, Eingabe.
- Gespeichert wird nur auf dem Gerät: `manualai_riftvanguard` (Auswahl, Siege, schnellster Sieg) und die drei gemeinsamen Schlüssel.

## Balance, Stand 2026-12-22
Gemessen mit simulierten Partien (je 10 bis 12 pro Paarung), nicht mit echten Spielern:
- Normal schlägt Leicht immer, Schwer schlägt Normal in etwa 9 von 10 Partien.
- Ein einfacher Test-Spieler, der den Helden stehen lässt und nur einkauft, schlägt Leicht und verliert knapp gegen Normal.
- Mittlere Dauer: 8 bis 11 Minuten.
- Bei verschiedenen Helden ist Ilva auf Normal gegen Renko im Nachteil. Deshalb ist „derselbe Held“ voreingestellt.

## Nicht geprüft
- Echte Handys und Tablets. Getestet wurde in Chromium bei 360, 390, 844 und 1280 px.
- Balance mit echten Spielern.
- Ob der Untertitel „Hero Line Wars“ im Seitentitel markenrechtlich unbedenklich ist. Offen, keine Rechtsberatung.

## Nächste Schritte
- Claude: durchspielen, die größten Schwächen verbessern, wieder veröffentlichen.
- Manuel: auf dem eigenen Handy spielen und sagen, was sich falsch anfühlt.

## Nachtrag 2026-12-22 (Stufe 2)
Neu, alles vorläufig (Claude), gilt bis Manuel es ändert:
- **Partie fortsetzen:** Die laufende Partie wird alle 5 Sekunden, in der Pause und beim Verlassen der Seite auf dem Gerät gespeichert (`manualai_riftvanguard_match`). Ein Test prüft, dass sie danach genauso weiterläuft wie ohne Unterbrechung. Kaputte oder fremde Stände werden verworfen.
- **Kurze Partie:** Voreinstellung. 40 Leben, mehr Startgold, Auszahlung alle 6 statt 10 Sekunden. Simuliert meist 4 bis 6 Minuten. Die lange Partie (8 bis 11 Minuten) bleibt wählbar. Werte in `LENGTHS`.
- **Aufstieg:** Zehn Rivalen nacheinander (`LADDER`), gespielt vom Computer. Fünf Figuren mit eigenem Spielstil (`RIVALS`): Sie kaufen anders ein, haben aber dieselben Regeln und Startwerte. Ein Sieg öffnet den nächsten.
- **Freies Spiel:** Stärke, Held des Rivalen und Länge frei wählbar wie in Stufe 1.
- Auf Android kurzes Vibrieren bei verlorenem Leben und gefallenem Helden, nur bei eingeschaltetem Ton.
- Handy quer: Zauberleiste ist jetzt ganz sichtbar. Der Hinweis auf den Laden entfällt, wenn schon eingekauft wurde.

Messung (simuliert, je Rivale 6 Partien pro Held): Der einfache Test-Spieler schlägt Rivale 1 immer und Rivale 2 meistens, danach hängt es vom Helden ab. Falk (Rivale 6) schlägt ihn immer. Wer den Helden nur stehen lässt, kommt also nicht bis oben.

Bauen: Nach jeder Änderung an `index.html` prüft `npm test` auch den Block `handy-app`. Fehlt er, schreibt `node mobile/build.mjs` ihn wieder hinein.

### Nicht geprüft
- Echte Handys, Vibration, Balance mit echten Spielern.

### Nächste Schritte
- Manuel hat am 2026-12-22 entschieden, nach dieser Stufe zu stoppen. Es ist nichts in Arbeit.
- Offen für später: Mehrspieler, weitere Helden, Balance nach echten Partien nachstellen.
