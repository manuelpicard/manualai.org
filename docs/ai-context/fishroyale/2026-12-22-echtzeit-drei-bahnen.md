# Fish Royale: Umbau zum Echtzeit-Kartenduell mit drei Bahnen

Stand: 22.12.2026 · von Claude · Maßgeblich bleibt der Code auf `main`.
Ersetzt für Fish Royale die Beschreibung „Quiz-Arena mit sechs Runden“ in `2026-10-10-conversation.md`.

## Entscheidungen

- 22.12.2026 (Manuel): Die Struktur orientiert sich am Genre von Clash Royale. Drei Bahnen: in der Mitte eine Seebahn, außen zwei Landbahnen.
- 22.12.2026 (Claude, vorläufig): Der alte Ablauf mit sechs Runden und Quizfragen entfällt.
- 22.12.2026 (Claude, vorläufig): Nur Genre-Mechaniken werden übernommen. Namen, Tiere, Türme, Arena, Werte und Oberfläche sind eigene Entwürfe.
- 22.12.2026 (Claude, vorläufig): Vier Bewegungsarten. Schwimmer nur in der Mitte, Läufer nur außen, Amphibien überall, Flieger über alles.
- 22.12.2026 (Claude, vorläufig): Jede Bahn hat einen Turm (Sandburg, Korallentor, Sandburg). Fällt einer, öffnet sich die Riesenmuschel dahinter. Wer sie knackt, gewinnt sofort.
- 22.12.2026 (Claude, vorläufig): Die Energie heißt Flut. Letzte 45 Sekunden: Springflut mit doppelter Flut. Bei Gleichstand 60 Sekunden Sturmflut, der nächste Turm entscheidet.
- 22.12.2026 (Claude, vorläufig): Fünf Rivalen mit steigendem Können. Sie bekommen dieselbe Flut wie der Spieler und schummeln nicht (Test vorhanden). Jeder der ersten vier Siege bringt zwei neue Karten.
- 22.12.2026 (Claude, vorläufig): Keine Kartenstufen, keine Käufe, keine Truhen.

## Aufbau von `apps/fishroyale/index.html`

- `<script id="engine">`: alle Regeln, Karten, Türme, Rivalen und der Computergegner. Kein DOM. Zahlen stehen oben in `RULES`, `CARDS`, `TOWERS`, `RIVALS`.
- `Art`: Zeichnungen auf Canvas, jedes Tier eine Funktion.
- Danach Texte (`T`, `CARD`, `RIVAL`), Ton, Ansicht, Startseite, Partie, Eingabe.
- Speicher: `fishroyale_save` (besiegte Rivalen, Deck, Einführung gesehen), dazu `manualai_lang`, `manualai_theme`, `manualai_sound`.
- Tests: `apps/test/fishroyale.test.mjs` lädt die Regeln und spielt ganze Partien.

Neue Karte: Eintrag in `CARDS`, Zeichnung in `Art`, Texte in `CARD`, dazu in `STARTER` oder bei einem Rivalen unter `gives`. Fehlt etwas davon, schlägt ein Test fehl.

## Balance

Eingestellt mit simulierten Partien Computer gegen Computer. Siegquote eines mittelguten Computerspielers mit dem Startdeck gegen die Rivalen: Käthe 85 %, Otto 54 %, Mo 35 %, Tante Tinte 33 %, Frau Muräne 23 % (je 100 Partien). Echte Menschen spielen anders. Die Werte sind ein Anfang.

## Quellen für die Tierfakten auf den Karten (geöffnet am 22.12.2026)

- Heringe: https://pubmed.ncbi.nlm.nih.gov/15101430/
- Schützenfische: https://en.wikipedia.org/wiki/Archerfish
- Winkerkrabben: https://en.wikipedia.org/wiki/Fiddler_crab
- Einsiedlerkrebs: https://scientificamerican.com/article/life-shell-game-hermit-crabs-exchange-shells
- Schildkröte: https://utmsi.utexas.edu/?p=2760
- Otter: https://en.wikipedia.org/wiki/Sea_otter
- Möwen: https://en.wikipedia.org/wiki/European_herring_gull
- Welle: https://en.wikipedia.org/wiki/Wind_wave
- Palmendieb: https://en.wikipedia.org/wiki/Coconut_crab
- Seeigel: https://www.thelivingcoast.org/2015/02
- Schlammspringer: https://oceanconservancy.org/blog/2023/05/18/can-fish-breathe-air/
- Knallkrebs: https://www.scientificamerican.com/article/snapping-shrimp/
- Pelikan: https://en.wikipedia.org/wiki/Brown_pelican
- Kugelfisch: https://en.wikipedia.org/wiki/Tetraodontidae
- Tinte: https://en.wikipedia.org/wiki/Cephalopod_ink
- Zitterrochen: https://en.wikipedia.org/wiki/Electric_ray

## Nicht geprüft

- Schwierigkeit mit echten Spielern.
- Safari und echte Telefone. Geprüft wurde in Chrome, auch mit Touch und kleinem Bildschirm.
- Vorlesen mit Screenreader.
- Marken- und Wettbewerbsrecht: Der Name enthält „Royale“ und die Struktur ist nah am Vorbild. Vor einem kommerziellen Start prüfen lassen (keine Rechtsberatung).

## Nächste Schritte

- Manuel: ein paar Partien spielen und sagen, was zu leicht, zu schwer oder unklar ist.
- Claude: Balance nach der Rückmeldung anpassen.

# Nachtrag 22.12.2026: Ausbaustufe 2

## Entscheidungen

- 22.12.2026 (Manuel): schneller ausbauen, alles wird Handy-App, Schleife aus Testen und Verbessern. Das Quizzen kommt zurück, mit einer großen Fragendatenbank.
- 22.12.2026 (Claude, vorläufig): Acht neue Karten (jetzt 24): Strandflöhe, Graureiher, Schwertfisch, Putzerfisch, Kokosregen, Krake, Quallentrio, Austernbank. Neue Fähigkeiten: Anlauf, Heilen, Rundumschlag, zusätzliche Flut.
- 22.12.2026 (Claude, vorläufig): „Offene See“ ist eine Liga gegen Computergegner. Sieg +30 Seemeilen, Niederlage −20, Unentschieden 0. Alle 100 Seemeilen liegt ein Hafen mit einer neuen Karte. Einen erreichten Hafen verliert man nicht. Die Gegner heißen in der App offen Computergegner. Wer abbricht, verliert nichts und trifft denselben Gegner wieder.
- 22.12.2026 (Claude, vorläufig): „Tagesflut“ ändert jeden Tag eine Regel. Beide Seiten spielen dasselbe Deck. Gezählt werden gewonnene Tage, keine Serie, damit kein Druck entsteht.
- 22.12.2026 (Claude, vorläufig): Offene See und Tagesflut öffnen sich nach dem ersten Sieg gegen einen Rivalen.
- 22.12.2026 (Claude, vorläufig): Jeder Rivale hat eine eigene Küste. Sie ändert nur das Aussehen.
- 22.12.2026 (Claude, vorläufig): Die Sturmflut nagt an allen Türmen in den Bahnen. So entscheidet sich fast jede Partie.
- 22.12.2026 (Claude, vorläufig): Auf dem Handy bleibt der Spielen-Knopf unten in Daumennähe.

## Aufbau

- Regeln: `HARBOUR_CARDS`, `TIDES`, `seaRival(miles, seed)`, `dayTide(day)`. `create()` nimmt `rules` und mischt sie über `RULES`; im Spiel gilt `g.R`.
- Oberfläche: `opponent(mode)` beschreibt den nächsten Gegner für alle drei Spielarten. `settle()` bucht das Ergebnis.
- Neue Hafenkarte: zusätzlich in `HARBOUR_CARDS` eintragen.
- Speicher: `fishroyale_save` hat neu `miles`, `best`, `trips`, `day`, `days`. Alte Spielstände laufen weiter.

## Behobene Fehler

- Tiere blieben hinter einem eigenen Gebäude stehen, wenn sie genau dahinter standen. Test vorhanden.
- Safari vor Version 16 kennt `roundRect` nicht. Dafür gibt es jetzt einen Ersatz.

## Balance

Türme haben 700 statt 900 Leben, die Muschel 1500. Dadurch fallen mehr Türme und weniger Partien gehen in die Sturmflut. Siegquote eines mittelguten Computerspielers mit dem Startdeck (je 100 Partien): Käthe 90 %, Otto 46 %, Mo 34 %, Tante Tinte 45 %, Frau Muräne 17 %. Offene See (je 50 Partien): 86 % bei 0 Seemeilen, 54 % bei 300, 38 % bei 900. In Zufallsdecks gewinnen alle Karten zwischen 41 und 63 %.

## Quellen für die neuen Tierfakten (geöffnet am 22.12.2026)

- Strandflöhe: https://en.wikipedia.org/wiki/Talitrus_saltator
- Graureiher: https://en.wikipedia.org/wiki/Grey_heron
- Schwertfisch: https://en.wikipedia.org/wiki/Swordfish
- Putzerfisch: https://en.wikipedia.org/wiki/Bluestreak_cleaner_wrasse
- Kokosnuss: https://en.wikipedia.org/wiki/Coconut
- Krake: https://en.wikipedia.org/wiki/Octopus
- Qualle: https://en.wikipedia.org/wiki/Jellyfish
- Auster: https://en.wikipedia.org/wiki/Oyster

## Nicht geprüft

- Schwierigkeit mit echten Spielern, Safari, echte Telefone, Screenreader. Geprüft wurde in Chrome, auch mit Touch bei 360 × 640.
- Marken- und Wettbewerbsrecht, siehe oben.

## Nächste Schritte

- Claude: Ausbaustufe 3 mit Quiz („Flaschenpost“): drei Fragen aus einer gewählten Kategorie, richtige Antworten geben Startvorteil im nächsten Duell. Wartet auf die Fragendatenbank (`quizfragen/`, eigener Thread).
- Claude: weiter testen und verbessern.
- Manuel: sagen, was zu leicht, zu schwer oder unklar ist.

# Nachtrag 22.12.2026: Verbesserungsrunde 3

- Claude, vorläufig: Nach jeder Partie ohne neue Karten steht ein Hinweis. Bei einem Sieg: die eigene Karte mit dem meisten Schaden an Türmen. Bei einer Niederlage: die gefährlichste Karte des Gegners und eine eigene, die dagegen hilft. War die Flut 25 Sekunden oder länger randvoll, kommt stattdessen dieser Hinweis. Alles gemessen, nichts geraten: `review()` in den Regeln.
- Claude, vorläufig: Über dem Deck steht eine Warnung, wenn etwas fehlt (Flieger, Seebahn, Landbahnen, zu teuer): `deckGaps()`.
- Handy quer: Spielfeld in voller Höhe, Karten rechts beim Daumen. Beim Ziehen schwebt die Karte über dem Finger. Vibration bei fallenden Türmen, zusammen mit dem Ton abschaltbar.
- Nicht geprüft: Vibration auf echten Geräten (Safari auf dem iPhone kennt sie nach meinem Wissen nicht).
- Nächste Schritte: Claude baut den Quizmodus „Flaschenpost“.

# Nachtrag 22.12.2026: Quiz „Flaschenpost“

- 22.12.2026 (Manuel): Das Quizzen soll es auch in Fish Royale geben, mit der großen Fragendatenbank.
- 22.12.2026 (Claude, vorläufig): Das Quiz ist ein eigener Modus und bremst das Duell nicht. Man wählt eine von drei Kategorien und beantwortet drei Fragen. Jede richtige Antwort gibt eine Flut mehr zum Start des nächsten Duells (höchstens drei). Flaschen zählen nicht zusammen, die bessere gilt. In der Tagesflut gilt der Rückenwind nicht, weil dort beide Seiten gleich starten.
- 22.12.2026 (Claude, vorläufig): Keine Zeitbegrenzung. Nach jeder Antwort steht ein Erklärsatz.
- 22.12.2026 (Claude, vorläufig): Die Schwierigkeit passt sich je Kategorie an. Neue Fragen kommen zuerst, danach die falsch beantworteten.
- Aufbau: `<script id="quizlogic">` enthält die Auswahl ohne DOM, `<script type="application/json" id="questions">` die Fragen. Der Start am 22.12.2026 hatte 77 Naturfragen aus dem Quiz von pwnd (PR 97). Am selben Tag kam die erste Lieferung der gemeinsamen Datenbank dazu: 375 Fragen in 7 Kategorien (Teich, Fluss & Meer, Seefahrt, Meeresmythen, Inseln & Küsten, Erde & Wetter, Tiere an Land, Pflanzen & Pilze). Quellen stehen in `quizfragen/fragen/`.
- Neu einbetten: `node quizfragen/export.mjs --cats wasser,erde/wetter,erde/gezeiten,erde/fluesse,laender/inseln,seefahrt,mythen/meer,pflanzen,landtiere --into apps/fishroyale/index.html --block questions`. Danach die Namen von `laender` („Inseln & Küsten“, „Islands & Coasts“) und `mythen` („Meeresmythen“, „Sea Myths“) im Block wieder setzen, weil das Spiel nur diese Unterthemen nutzt. Fragen nie in der App ändern, sondern in der Datenbank.
- Speicher: `fishroyale_save.quiz` (Rückenwind, Zähler, Niveau je Kategorie, gesehene und falsch beantwortete Fragen).
- 22.12.2026 (Manuel): Begonnenes fertig machen, dann aufhören. Weitere Ausbaustufen sind damit nicht geplant.
- Leistung: Zeichnen und Regeln brauchen rund 1 ms je Bild bei 46 Tieren (Chrome auf dem Server, ohne Handy gemessen). Kein Umbau nötig.

## Nicht geprüft

- Echte Telefone, Safari, Screenreader, Schwierigkeit mit echten Spielern.
- Marken- und Wettbewerbsrecht vor einem kommerziellen Start (keine Rechtsberatung).

## Nächste Schritte

- Manuel: spielen und sagen, was zu leicht, zu schwer oder unklar ist. Claude arbeitet erst danach weiter.
