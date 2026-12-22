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
