# pwnd: Umbau zum Aufbauspiel am Teich

Stand: 22.12.2026 · von Claude · Maßgeblich bleibt der Code auf `main`.
Gilt vor `2026-10-10-conversation.md`. Die dort offene Produkt-Richtung ist damit entschieden: Aufbauspiel zuerst, Quizbattle später als weitere Funktion.

## Entscheidungen

- 22.12.2026 (Manuel): Die Struktur soll zuerst sehr nah am Genre von Clash of Clans sein. Der Quizbattler kommt später als weitere Funktion dazu.
- 22.12.2026 (Claude, vorläufig): Nur Genre-Mechaniken werden übernommen. Namen, Tiere, Gebäude, Grafik, Karten, Level, Werte und Oberfläche sind eigene Entwürfe.
- 22.12.2026 (Claude, vorläufig): Das Aufbauspiel ist die Startseite `/pwnd/`. Das bisherige Quiz bleibt spielbar unter `/pwnd/quiz/` und ist im Spielmenü verlinkt. Es ist noch nicht mit dem Dorf verbunden. (Überholt durch den Nachtrag unten.)
- 22.12.2026 (Claude, vorläufig): Ressourcen sind Energie, Wasser, Luft und Liebe, dazu Honig aus dem Neuaufbau. Liebe gibt es nur durch Spielen (Ziele, Aufräumen, Blüten). Sie beschleunigt Bauzeiten und bezahlt weitere Biber. Es gibt keine Käufe.
- 22.12.2026 (Claude, vorläufig): Alle Gegner sind Computerdörfer. Das steht im Spiel. Keine echten Mitspieler, keine Live-KI, kein Konto.
- 22.12.2026 (Claude, vorläufig): Der Fuchs greift höchstens einmal je Abwesenheit an, erst ab Teichkern 2, erst nach 3 Stunden und nie bei aktivem Schutz. Gebäude bleiben immer heil, Liebe wird nie geraubt.
- 22.12.2026 (Claude, vorläufig): `apps/pwnd/rebuild/` bleibt unverändert liegen. Die Regel „statische Seite bleibt Standard, bis es einen Node-Host gibt“ gilt weiter: Auch das Aufbauspiel ist eine statische Seite.

## Was das Spiel heute kann

- Dorf auf 28 × 28 Feldern: 15 Gebäudearten plus Schilfwall, Teichkern Stufe 1 bis 5, Bauzeiten, 2 bis 5 Biber als Bauleute, Verschieben, Abbrechen, Hindernisse aufräumen.
- Nachbarschaft: Seerose oder Windrad nahe am Quellbecken und Bienen nahe an der Seerose bringen ein Viertel mehr.
- 7 Tiere als Truppen, je 4 Stufen über die Eulenwarte.
- 12 feste Fuchsdörfer mit einmaliger Beute, dazu Überfälle auf erzeugte Computerdörfer mit Perlen und fünf Ligen.
- Kampf in Echtzeit bis 3 Minuten, bis zu drei Blüten (halbes Dorf, Teichkern, ganzes Dorf).
- Fuchsbesuch während der Abwesenheit, Berichte mit Wiederholung, Übung gegen das eigene Dorf.
- 25 Ziele, Spielstand als Datei sichern und laden.

## Aufbau von `apps/pwnd/index.html`

- `<script id="pwnd-engine">`: alle Regeln, kein DOM. Zahlen stehen oben in `BUILDINGS`, `TROOPS`, `STAGES`, `OBSTACLES`, `LEAGUES`, `QUESTS`. Gleiche Startwerte ergeben immer den gleichen Kampf. Darauf beruhen Wiederholung und Tests.
- `<script id="pwnd-text">`: Texte Deutsch und Englisch mit gleichen Schlüsseln.
- `<script id="pwnd-art">`: Zeichnungen auf Canvas.
- `<script id="pwnd-app">`: Ansicht, Eingabe, Ton, Speichern.
- Speicher: `pwnd_village_v1` (Dorf), `pwnd_village_tab` (welcher Tab gerade spielt), dazu `manualai_lang`, `manualai_theme`, `manualai_sound`. Alles bleibt im Browser.
- `unpack` prüft jeden Wert einer geladenen Datei einzeln. Neue Felder im Spielstand müssen dort ergänzt werden, sonst gehen sie beim Laden verloren.
- Tests: `apps/test/pwnd-base-builder.test.mjs`.

Neues Gebäude: Eintrag in `BUILDINGS`, Zeichnung in `pwnd-art`, Text unter `b` in beiden Sprachen, Platz in `makeBase` für Computerdörfer.

## Balance

Eingestellt mit simulierten Kämpfen. Die ersten drei Fuchsdörfer fallen mit einem vollen Lager der Stufe 1. Die Dörfer 7 und 8 sind für Teichkern 3 schwer und mit Teichkern 4 gut zu schaffen. Dorf 12 ist mit voller Armee auf Teichkern 5 knapp. Gut gebaute eigene Dörfer halten dem Fuchs ab Teichkern 3 fast immer stand. Echte Menschen spielen anders. Die Werte sind ein Anfang.

## Nachtrag 22.12.2026: Quizduell im Dorf und Daumenbedienung

- 22.12.2026 (Manuel): Für pwnd und Fish Royale soll eine große Fragendatenbank entstehen, Vorbild ist Quizduell. 22.12.2026 (Manuel): Alle Apps sollen Handy-Apps werden.
- 22.12.2026 (Claude, vorläufig): Das Quizduell gehört jetzt zum Dorf. Drei Runden mit je drei Fragen gegen den Fuchs. Runde 1 und 3 wählt der Spieler das Thema aus drei Vorschlägen, Runde 2 wählt der Fuchs. Es zählt, wer mehr weiß. Schnelligkeit bringt keine Punkte.
- 22.12.2026 (Claude, vorläufig): 20 Sekunden je Frage, auf Wunsch ohne Zeitdruck. Nach jeder Antwort steht die Erklärung.
- 22.12.2026 (Claude, vorläufig): Drei Duelle mit Vorräten liegen bereit, alle zwei Stunden kommt eins dazu. Danach kann man ohne Vorräte weiterspielen. Je zehn neu gelöste Fragen gibt es 5 Liebe.
- Anlass: In der Simulation hatte ein neuer Spieler zwischen Minute 5 und 23 wenig zu tun. Das Duell füllt diese Zeit.
- Den Fuchs spielt der Computer. Er wird mit jedem Sieg etwas besser, macht aber immer Fehler.
- Fragen stehen im Block `<script type="application/json" id="quiz-questions">`: `{"cats":{"key":{"de","en"}},"q":[{"id","cat","level","de":{"q","a","why"},"en":{…}}]}`. Die richtige Antwort steht an Stelle 0. Neue Pakete werden dort eingesetzt, am Code ändert sich nichts. Die ids stammen aus der Fragendatenbank und bleiben fest, weil der Spielstand gelöste Fragen über die id merkt.
- Die ersten 77 Fragen wurden am 22.12.2026 an den Seiten der englischen Wikipedia geprüft, die in der Fragendatenbank als Quelle stehen.
- Auf dem Handy liegen Einsammeln, Quizduell und Ziele jetzt unten. Fenster öffnen unten und lassen sich nach unten wegziehen.
- `/pwnd/quiz/` bleibt erreichbar und ist klein im Menü verlinkt.

## Nicht geprüft

- Schwierigkeit und Tempo mit echten Spielern, vor allem die ersten 15 Minuten.
- Safari und echte Telefone. Geprüft wurde in Chrome, auch mit Touch, kleinem Bildschirm und Querformat.
- Vorlesen mit Screenreader.
- Marken- und Wettbewerbsrecht: Die Struktur ist nah am Vorbild. Vor einem kommerziellen Start prüfen lassen (keine Rechtsberatung).

## Nächste Schritte

- Claude: Fragenpakete aus der großen Datenbank einsetzen, danach Kampfhilfen und Fallen.
- Manuel: das Dorf ein paar Tage spielen und sagen, was zu schnell, zu langsam oder unklar ist.
- offen: Angriffe zwischen echten Spielern brauchen einen Server mit Datenbank und Konten.
