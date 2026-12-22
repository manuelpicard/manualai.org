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
- Helden: Ilvar (Nahkampf, Stärke), Sira (Fernkampf, Agilität), Neru (Fernkampf, Intelligenz). Höchststufe 15.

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

## Nicht geprüft

- Schwierigkeit mit echten Spielern.
- Echte Telefone und Safari. Geprüft wurde in Chrome mit Touch bei 360 × 640 und 390 × 844.
- Vorlesen mit Screenreader. Das Spielfeld selbst ist ein Canvas und wird nicht vorgelesen.

## Nächste Schritte

- Claude: weitere Helden und Gründe zum Wiederkommen, danach Balance nachstellen.
- Manuel: eine Partie spielen und sagen, was zu leicht, zu schwer oder unklar ist.
