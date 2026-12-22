# Tauben vs. Krähen: Umbau zum Stadtspiel (Stand 2026-12-22)

Gilt vor dem älteren Kontext in `2026-10-10-conversation.md`. Maßgeblich bleibt der Code auf `main`.

## Ergebnis

Aus dem Spiel mit fünf Parkfeldern ist ein rundenbasiertes Strategiespiel in einer Stadt geworden. Man führt Tauben oder Krähen Viertel für Viertel durch die Stadt, allein gegen den Computer.

- Sechs Stadtteile, jeder mit eigener Karte, als Kampagne für Tauben und für Krähen.
- Zehn Vogelarten, jede mit einem eigenen Trick.
- Freies Spiel: jede Karte, beide Seiten, vier Stufen für den Computer.
- Vogelbuch mit einem belegten Fakt je Art.

## Entscheidungen

- 2026-12-22, Manuel: TaubenVSKrähen ist eigene Strategie, keine Adaption (Projektanweisung).
- 2026-12-22, Manuel: Alle Apps werden Handy-Apps. Alles Begonnene fertig machen, danach stoppen.
- 2026-12-22, Claude, **vorläufig**:
  - Rundenbasiert bleibt. Ein Vogel pro Viertel, ein Flug und ein Angriff pro Vogel und Runde.
  - Kein Zufall im Kampf. Vor dem Antippen steht da, wie viele Herzen ein Angriff kostet. Deshalb gibt es auch „Zurücknehmen“.
  - Krumen sind die einzige Währung. Bäckereien und Märkte bringen mehr davon.
  - Karten sind von beiden Seiten gleich. Der Spieler sitzt immer unten und beginnt.
  - Der Name lautet „Tauben vs. Krähen“, englisch „Pigeons vs. Crows“. Der Schreibfehler „pidgeons“ ist weg. Der Ordner heißt weiter `TaubenVSKrähen`.
  - Keine Käufe, keine Konten, keine Zeitlimits.

## Regeln

| Thema | Regel |
|---|---|
| Sieg | drei Viertel der Stadt, oder das letzte Nest des Gegners eine Runde halten, oder am Ende mehr Viertel. Im ersten Stadtteil gibt es keine Nester, dort zählt auch „alle verjagt“. |
| Gleichstand am Ende | bis zu 5 Runden Verlängerung, danach Unentschieden |
| Krumen | 3 pro Runde, Bäckerei +1, Markt +2 |
| Orte | Park heilt 2, Turm schützt um 1, auf dem Fluss kann niemand landen |
| Neben einem Gegner | endet der Flug (außer bei der Brieftaube) |
| Nest | freies Nest antippen, Vogel wählen, ausbrüten. Der neue Vogel ist ab der nächsten Runde dran. |
| Schwarmkraft | ab Runde 3, danach alle 4 Runden. Tauben: „Großer Klecks“ (3 Schaden, 1 für Nachbarn). Krähen: „Noch mal!“ (ein Vogel darf noch einmal). |
| Sterne | Sieg, schnell genug, wenig Verluste |

| Vogel | Krumen | Herzen | Angriff | Flug | Trick |
|---|---|---|---|---|---|
| Stadttaube | 3 | 8 | 2 | 2 | +1 je Freund neben dem Ziel, höchstens +2 |
| Brieftaube | 4 | 5 | 2 | 4 | fliegt an Gegnern vorbei |
| Turteltaube | 4 | 7 | 2 | 2 | heilt Nachbarn um 2 |
| Ringeltaube | 5 | 12 | 2 | 2 | Nachbarn stecken 1 weniger ein |
| Kropftaube | 6 | 9 | 3 | 2 | schubst den Gegner weiter |
| Nebelkrähe | 4 | 6 | 3 | 2 | heilt 2, wenn sie jemanden verjagt |
| Dohle | 3 | 5 | 2 | 3 | klaut 1 Krume je Angriff |
| Eichelhäher | 5 | 4 | 2 | 2 | wirft zwei Viertel weit |
| Elster | 5 | 5 | 3 | 3 | bekommt nichts zurück |
| Kolkrabe | 8 | 9 | 4 | 2 | Gegner neben ihm hacken 1 schwächer |

## Aufbau von `apps/TaubenVSKrähen/index.html`

- `<script id="engine">`: Objekt `Stadt`. Karten, Regeln, Kämpfe, Missionen, Computergegner. Kein Zugriff auf die Seite. `apps/test/tauben.test.mjs` lädt genau diesen Block.
- Zweites Skript: `Art` zeichnet Vögel, Häuser und Orte als SVG. Danach kommen Texte (`T.de`, `T.en`), Ton (Web Audio), Bedienung und Animation.
- Eine Aktion ist ein kleines Objekt, zum Beispiel `{k:'fly',u:3,to:12}`. `Stadt.act(partie, aktion, ereignisse)` prüft und führt sie aus. Die Animation spielt nur die Ereignisse nach.
- Spielstand: `taubenkraehen_save` in localStorage (Sterne, Seite, gesehene Tipps, laufende Partie). Kaputte oder fremde Stände werden sauber verworfen. Das alte Spiel hatte keinen Spielstand.
- Der Block `handy-app:start` bis `handy-app:end` kommt aus `mobile/build.mjs` und bleibt, wie er ist.
- Aus `server.js` sind drei Werte des alten Spiels entfernt (Zugzeit, KI-Pause, Siegfelder). Niemand hat sie gelesen.

## Balance

Gemessen mit Partien Computer gegen Computer, 16 Partien je Zeile, kleine Stichprobe. „Achtlos“ übersieht Vögel und plant nicht, „umsichtig“ prüft mehrere Züge und die Antwort des Gegners.

| Stadtteil | Tauben: achtlos | Tauben: umsichtig | Krähen: achtlos | Krähen: umsichtig |
|---|---|---|---|---|
| Der Stadtpark | 100 % | 100 % | 100 % | 100 % |
| Die Bäckergasse | 100 % | 100 % | 100 % | 100 % |
| Am Fluss | 94 % | 100 % | 81 % | 100 % |
| Rund um die Türme | 88 % | 100 % | 25 % | 94 % |
| Markttag | 38 % | 88 % | 56 % | 88 % |
| Die ganze Stadt | 13 % | 88 % | 25 % | 100 % |

So oft gewinnt die Seite des Spielers. Eine Partie dauert dabei im Schnitt 3 bis 12 Runden.

## Quellen der Vogelfakten (geöffnet am 2026-12-22)

- Stadttauben erkennen Fütterer: https://www.sciencedaily.com/releases/2011/07/110703132527.htm
- Brieftauben folgen Straßen: https://www.aljazeera.com/news/2004/2/7/secret-of-homing-pigeons-revealed
- Turteltaube, Sahel und Nachtflug: https://www.birdlife.org/news/2024/06/12/migratory-bird-of-the-month-turtle-dove
- Ringeltaube, Inhalt des Kropfs: https://www.discoverwildlife.com/animal-facts/birds/facts-about-woodpigeons
- Kropftaube, Darwin 1868: https://en.wikipedia.org/wiki/English_Pouter
- Dohle und Blicke: https://www.sciencedaily.com/releases/2009/04/090402124238.htm
- Nebelkrähe und Rabenkrähe: https://www.lmu.de/en/newsroom/news-overview/news/birds-of-a-feather-c86c16e3.html
- Elster vor dem Spiegel: https://pmc.ncbi.nlm.nih.gov/articles/PMC2517622
- Eichelhäher: https://www.nabu.de/tiere-und-pflanzen/voegel/portraets/eichelhaeher/
- Kolkrabe plant 17 Stunden voraus: https://www.scientificamerican.com/article/nevermore-or-tomorrow-ravens-can-plan-ahead/

## Geprüft im Testbrowser (Chromium)

- Alle Stadtteile auf beiden Seiten mit echten Tipp-Ereignissen gespielt (ein Skript tippt die Knöpfe), Hochformat, hell und dunkel, Deutsch und Englisch. Dabei gefunden und behoben: Saß ein Gegner in einem von zwei eigenen Nestern, ließ sich am anderen Nest nichts ausbrüten. Dafür gibt es jetzt einen Test.
- 360 x 640: nichts ragt heraus, Knöpfe ab 40 px, Schrift ab 12 px, kleinstes Viertel 47 px.
- Querformat, Desktop, Tastatur, reduzierte Bewegung, Neuladen mitten in der Partie, vier Arten kaputter Spielstände.

## Nicht geprüft

- Echte Telefone, Safari, Vorlese-Programme.
- Ob echte Menschen die Regeln ohne Hilfe verstehen und ob die Schwierigkeit passt.
- Rechenzeit des stärksten Gegners auf langsamen Telefonen (am Rechner im Schnitt 0,2 Sekunden, höchstens 0,5 Sekunden pro Zug).

## Nächste Schritte

- Manuel: einmal auf dem Handy spielen und sagen, ob es zu leicht, zu schwer oder unklar ist.
- Claude: erst nach neuem Auftrag weiter. Ideen, nichts davon begonnen: Oma mit Brottüte als Ereignis, Tagesstadt, weitere Stadtteile, zu zweit an einem Gerät.
