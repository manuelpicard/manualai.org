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
