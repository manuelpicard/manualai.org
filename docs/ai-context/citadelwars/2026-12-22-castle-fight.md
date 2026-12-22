# Citadel Dominion: Umbau nach Castle Fight (2026-12-22)

## Entscheidungen
- 2026-12-22, Manuel: „Such selbst nach dem beliebteste Castle wars“. Das ersetzt die frühere Vorlage „Castle Wars 2.0“.
- 2026-12-22, Manuel: Alle Apps sollen Handy-Apps werden. Angefangenes fertig machen, danach stoppen.
- Vorläufig (Claude), gilt bis Manuel es ändert:
  - **Vorlage ist Castle Fight.** Es ist mit großem Abstand das meistgespielte Spiel dieser Art (Zahlen unten). Maps, die wörtlich „Castle Wars“ heißen, werden kaum noch gespielt.
  - Nur Spielmechaniken übernommen. Namen, Figuren, Texte, Grafik, Karte und alle Zahlen sind selbst gestaltet. Es wurde keine Kartendatei geöffnet.
  - Erst gegen den Computer, Mehrspieler später.
  - Eine Runde dauert meist 3 bis 5 Minuten, damit sie aufs Handy passt.
  - Der Name „Citadel Dominion“ bleibt. Die drei Völker heißen Waldwacht, Glutschmiede und Nebelmoor.

## Welche Vorlage ist die beliebteste?
Abgerufen am 2026-12-22:

| Quelle | Castle Fight | Maps namens „Castle Wars“ |
|---|---|---|
| [wc3tracker.com](https://wc3tracker.com/most-played-maps), gespielte Runden | Perks Edition: 90.305 (Platz 7), DE Beta: 17.052 (Platz 41) | 5 |
| Hive Workshop, Downloads | Version 1.30: rund 52.800 | nicht ausgewertet |
| epicwar.com und wc3maps.com, Downloads | nicht ausgewertet | V2.0: 1.321, Pie’s Castle Wars v2.3: 1.271 |

„Castle Wars (7.8) Legendary AI“ ist trotz des Namens selbst eine Castle-Fight-Variante.

## Was übernommen wurde
| Mechanik im Original | Bei uns |
|---|---|
| Ein Baumeister setzt Gebäude vor die eigene Burg | zwölf Bauplätze, Karte antippen, Platz antippen |
| Gebäude schicken in festem Takt Truppen, die niemand steuert | gleich, 12 bis 19 Sekunden je nach Haus |
| Gold kommt in festen Abständen, Gebäude erhöhen es | alle 10 Sekunden, 7 % vom Wert der Truppenhäuser |
| Schatzkammer und besondere Gebäude | eine Schatzkammer, je Volk ein besonderes Haus |
| Angriffs- und Rüstungsarten kontern sich | vier Waffen gegen leicht, schwer, Luft, Gebäude |
| Einmaliger Notfallzauber | Glocke, einmal je Runde, nur die eigene Hälfte |
| Türme nur auf der eigenen Seite, begrenzt | höchstens drei Wachtürme |
| Mehrere Runden bis zum Sieg | eine Runde oder zwei Siege |

Eigene Ergänzung: Ab Minute 5 („Abendrot“) halten Gebäude und Burgen immer weniger aus. Nach 10 Minuten zählt, welche Burg besser dasteht. So endet jede Runde.

## Aufbau von `apps/citadelwars/index.html`
- `<script id="engine">`: Regeln ohne DOM (`CitadelDominion`). Beide Seiten nutzen dieselben Befehle `build`, `upgrade`, `sell`, `ring`. Ein Mehrspieler kann hier ansetzen. Fester Takt von 1/30 Sekunde und eigener Zufall mit Startwert.
- Danach die Zeichnungen (`Art`, alles als Code, keine Bilddateien) und die Oberfläche (Texte DE/EN, Eingabe, Ton).
- Hochkant liegt die eigene Burg unten, quer und am Rechner links. Es ist dasselbe Feld, nur gedreht.
- Gespeichert wird nur auf dem Gerät: `citadel_save` (Auswahl, Siege, schnellster Sieg), `citadel_round` (laufende Runde, wird nach dem Weiterspielen gelöscht) und die drei gemeinsamen Schlüssel.

## Balance, Stand 2026-12-22
Gemessen mit simulierten Runden, nicht mit echten Spielern. Skript: `node docs/ai-context/citadelwars/balance.mjs duels|rounds`.
- Völker gegeneinander: 48 bis 50 % (je 40 Runden).
- „Wachsam“ schlägt „Gemütlich“ in 95 %, „Gerissen“ schlägt „Wachsam“ in 83 % (je 40 Runden).
- „Gerissen“ bekommt 15 % mehr Gold. Das steht offen auf der Startseite. Die anderen beiden spielen ohne Vorteil.
- Ein einfacher Test-Spieler, der gemischt und ohne Plan baut, schlägt „Gemütlich“ in 92 %, „Wachsam“ in 40 % und „Gerissen“ in 18 % (je 60 Runden).
- Nur eine Truppenart zu bauen gewinnt gegen „Wachsam“ und „Gerissen“ höchstens in 30 %.
- Mittlere Dauer: 3 bis 3,5 Minuten.
- Die Tabelle `DUEL` in den Regeln ist gemessen. Sie steuert „Stark gegen“ und „Schwach gegen“ sowie den Computergegner. Nach Änderungen an `UNITS` oder `MUL` neu messen und ersetzen.

## Nicht geprüft
- Echte Handys und Safari. Getestet wurde in Chrome bei 320, 360, 390, 768, 1024 und 1280 px sowie quer bei 640, 667 und 844 px.
- Balance und Verständlichkeit mit echten Spielern.
- Die Originalkarte selbst. Die Mechaniken stammen aus Beschreibungen im Netz.

## Nächste Schritte
- Nichts in Arbeit. Manuel hat am 2026-12-22 entschieden, nach dieser Stufe zu stoppen.
- Manuel: auf dem eigenen Handy spielen und sagen, was sich falsch anfühlt.
- Offen für später: Mehrspieler, weitere Völker, eine Reihe von Gegnern nacheinander.
