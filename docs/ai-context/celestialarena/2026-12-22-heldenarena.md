# Celestial Colosseum: Umbau zur Heldenarena

Stand: 22.12.2026 · von Claude · Maßgeblich bleibt der Code auf `main`.

## Entscheidungen

- 22.12.2026 (Manuel): Die Warcraft-Adaptionen bauen auf den Originalen auf. Vorlage hier: Angel Arena Allstars. Alle Apps werden Handy-Apps.
- 22.12.2026 (Claude, vorläufig): Vorbild ist die Fassung von [Blokkade](https://www.hiveworkshop.com/threads/blokkades-angel-arena-allstars-2-2-1b.331664/) (geöffnet am 22.12.2026). Übernommen sind nur Spielmechaniken. Namen, Figuren, Texte, Grafik, Karte und Werte sind eigene Entwürfe. Keine Kartendatei wurde geöffnet.
- 22.12.2026 (Claude, vorläufig): Erst gegen den Computer, Mehrspieler später.
- 22.12.2026 (Claude, vorläufig): Duelle kommen nach 90 Sekunden und dann alle 95 Sekunden Jagd. Im Vorbild sind es 5 bis 15 Minuten. Eine Partie dauert so etwa 8 bis 9 Minuten.
- 22.12.2026 (Claude, vorläufig): Auf „Normal“ gelten für den Rivalen genau die Regeln des Spielers. „Leicht“ sammelt 30 % weniger Gold und Erfahrung, „Schwer“ 15 % mehr. Das steht im Startbildschirm.
- 22.12.2026 (Claude, vorläufig): Der Knopf „Sofortiges Duell“ entfällt. Sonst könnte man Duelle erzwingen, sobald man vorn liegt.

## Regeln

- Jede Seite hat 20 Leben (kurze Partie: 10). Ein Tod auf der Karte kostet 1, ein verlorenes Duell 5. Wer bei 0 ist, verliert.
- Monster haben Reichweite, Pause und Heimatplatz. Sie wehren sich, verfolgen ein Stück und kehren dann geheilt zurück. Sie wachsen mit der Spielzeit.
- Das Duell dauert höchstens 45 Sekunden. Ab Sekunde 18 wird der Ring enger. Läuft die Zeit ab, gewinnt, wer den größeren Anteil Leben hat.
- Gekauft wird nur im eigenen Heiligtum. Der Rückruf dauert 2,5 Sekunden und bricht bei Schaden ab.
- Sechs Teile, drei Kombinationen, drei stärkste Gegenstände. Für die stärksten braucht man einen Sternkern vom Nachtschlund, dem Boss in der Mitte.
- Helden zum Start: Ilvar (Nahkampf, Stärke), Sira (Fernkampf, Agilität), Neru (Fernkampf, Intelligenz). Drei weitere stehen im Nachtrag. Höchststufe 15.

## Aufbau von `apps/celestialarena/index.html`

- `<script id="celestial-engine">`: alle Regeln, Werte und der Computergegner. Kein DOM. Zahlen stehen oben in `RULES`, `MONSTERS`, `HEROES`, `ITEMS`, `LEVELS`.
- Zweiter Block: Texte (`TEXT`, `NAMES`), Symbole, Ton, Zeichnung auf Canvas, Bedienung, Bildschirme. Wirkungen von Gegenständen und Fähigkeiten werden aus den Zahlen der Regeln erzeugt, damit Text und Spiel nicht auseinanderlaufen.
- Speicher: `manualai_celestial_match` (offene Partie), `manualai_celestial_record` (Siege), `manualai_celestial_choice` (letzte Auswahl), dazu `manualai_lang`, `manualai_theme`, `manualai_sound`. Alles bleibt auf dem Gerät.
- Tests: `apps/test/celestialarena.test.mjs`.

## Balance

Eingestellt mit simulierten Partien Computer gegen Computer. Ein Computerspieler auf „Normal“ gewinnt gegen „Leicht“ rund 9 von 10 Partien, gegen „Schwer“ rund 3 von 10. Kein Held gewinnt gegen einen anderen immer. Echte Menschen spielen anders, die Werte sind ein Anfang.

## Nachtrag 22.12.2026: Ereignisse und Hilfen

Alle Punkte: Claude, vorläufig.

- Ab der zweiten Jagd kommt je Jagd ein Ereignis, wie im Vorbild, aber eigene Entwürfe: Goldregen (Münzen fallen spiegelgleich auf beiden Hälften), Wettlauf zur Sternlaterne (wer dort 2,5 Sekunden allein steht, bekommt bis nach dem nächsten Duell +15 % Schaden und +10 % Tempo), doppelte Beute (25 Sekunden doppeltes Gold). Der Rivale nutzt die Ereignisse auch.
- Lager zeigen, ob der eigene Held sie gerade schafft: Haken, Ausrufezeichen oder Kreuz, dazu Farbe. Die Schätzung ist dieselbe, die auch der Rivale benutzt (`forecast`).
- Schnellkauf: Im Heiligtum schlägt ein Knopf den nächsten sinnvollen Kauf vor (`wish`). Taste F.
- Ein von selbst gewähltes Ziel wird höchstens 310 Einheiten weit verfolgt. Vorher lief der Held dem Rivalen bis nach Hause nach.
- Gespeicherte Partien haben jetzt Version 2. Ältere werden verworfen.

## Nachtrag 22.12.2026: Turnier und drei neue Helden

Entscheidung Manuel, 22.12.2026: „ok mach alles was gestartet wurde fertig, stoppe dann aber“. Diese Stufe war begonnen und ist damit die letzte. Alles Weitere steht unter „Nächste Schritte“ als offen.

Alle Punkte ab hier: Claude, vorläufig.

- Neue Helden, eigene Entwürfe: Brana (Nahkampf, Stärke: Sprung mit Betäubung, Feuer um sich herum, weniger Schaden), Kesh (Nahkampf, Agilität: taucht hinter dem Ziel auf, weicht im Nebel aus, Wirbel), Mirra (Fernkampf, Intelligenz: Schwarm am Ziel, Heilung mit bremsendem Honig, Bienen).
- Das Turnier hat zehn Runden (`LADDER`). Jeder Sieg öffnet die nächste. Der Rivale sammelt zuerst 40 % weniger Gold und Erfahrung als der Spieler, am Ende 10 % mehr. Der Anteil steht vor jeder Runde auf dem Bildschirm. Neun Runden gehen über 10 Leben, die letzte über 20.
- Sterne nach übrigen Leben: ein Stern für den Sieg, zwei ab der Hälfte, drei ab vier Fünfteln.
- Sonderregeln (`TWISTS`) gelten für beide Seiten: Goldrausch, Sternenfall, Eilmarsch, Enger Ring, Riesenwuchs, Glasklingen, Flinke Hände.
- Medaillen je Held für einen Sieg auf Leicht, Normal und Schwer, in Turnier und freier Partie.
- Das Turnier ist die Voreinstellung. So muss ein neuer Spieler weder Stärke noch Länge wählen.
- Speicher: neu `manualai_celestial_path` (Sterne). `manualai_celestial_record` enthält jetzt auch Medaillen. Gespeicherte Partien haben Version 3, Version 2 wird übernommen (`adopt`).
- Balance: 15 Heldenpaarungen mit je 24 Partien Computer gegen Computer, Siegquote je Paarung zwischen 25 und 75 %. Im Turnier gewinnt ein schwacher Computerspieler die ersten beiden Runden fast immer, Runde 10 nie. Ein normaler gewinnt Runde 10 in etwa einem von fünf Versuchen.

## Nicht geprüft

- Schwierigkeit mit echten Spielern.
- Echte Telefone und Safari. Geprüft wurde in Chrome mit Touch bei 360 × 640 und 390 × 844.
- Vorlesen mit Screenreader. Das Spielfeld selbst ist ein Canvas und wird nicht vorgelesen.

## Nächste Schritte

- Manuel: ein paar Turnierrunden auf dem eigenen Handy spielen und sagen, was zu leicht, zu schwer oder unklar ist.
- Offen, nicht begonnen: Tageskampf, Sonderregeln in der freien Partie, weitere Gegenstände, Mehrspieler.
