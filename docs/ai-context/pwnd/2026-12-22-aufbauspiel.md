# pwnd: Umbau zum Aufbauspiel am Teich

Stand: 22.12.2026 · von Claude · Maßgeblich bleibt der Code auf `main`.
Gilt vor `2026-10-10-conversation.md`. Die dort offene Produkt-Richtung ist damit entschieden: Aufbauspiel zuerst, Quizbattle später als weitere Funktion.

## Entscheidungen

- 22.12.2026 (Manuel): Die Struktur soll zuerst sehr nah am Genre von Clash of Clans sein. Der Quizbattler kommt später als weitere Funktion dazu.
- 22.12.2026 (Claude, vorläufig): Nur Genre-Mechaniken werden übernommen. Namen, Tiere, Gebäude, Grafik, Karten, Level, Werte und Oberfläche sind eigene Entwürfe.
- 22.12.2026 (Claude, vorläufig): Das Aufbauspiel ist die Startseite `/pwnd/`. Das bisherige Quiz bleibt spielbar unter `/pwnd/quiz/` und ist im Spielmenü verlinkt. Es ist noch nicht mit dem Dorf verbunden.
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
- 23 Ziele, Spielstand als Datei sichern und laden.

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

## Nicht geprüft

- Schwierigkeit und Tempo mit echten Spielern, vor allem die ersten 15 Minuten.
- Safari und echte Telefone. Geprüft wurde in Chrome, auch mit Touch, kleinem Bildschirm und Querformat.
- Vorlesen mit Screenreader.
- Marken- und Wettbewerbsrecht: Die Struktur ist nah am Vorbild. Vor einem kommerziellen Start prüfen lassen (keine Rechtsberatung).

## Nächste Schritte

- Claude: Stufe 2 mit Fallen, Kampfhilfen und der Verbindung zum Quiz.
- Manuel: das Dorf ein paar Tage spielen und sagen, was zu schnell, zu langsam oder unklar ist.
- offen: Angriffe zwischen echten Spielern brauchen einen Server mit Datenbank und Konten.
