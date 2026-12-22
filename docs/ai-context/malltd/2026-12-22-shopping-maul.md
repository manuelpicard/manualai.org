# MegaMall Rush nach Shopping Maul

Stand: 22.12.2026. Maßgeblich ist immer der Code in `apps/malltd/index.html`.

## Entscheidungen

- 22.12.2026, Manuel: Vorlage ist die Warcraft-III-Map „Shopping Maul“ von Fangmich.
- 22.12.2026, Manuel: Alle Apps sollen Handy-Apps werden.
- 22.12.2026, vorläufig (Claude): Gegner sind erfundene Ämter, Kunden bringen Geld.
- 22.12.2026, vorläufig (Claude): Übernommen werden nur Mechaniken. Namen, Figuren, Texte, Karte und Werte sind eigene. Keine echten Marken oder Behörden, keine Inhalte aus der Map-Datei.
- 22.12.2026, vorläufig (Claude): Gewinn = Kasse + Bank − Startgeld. Verbautes Geld fehlt am Ende. Das ist die Spannung des Spiels.

## Was von der Vorlage kommt

Laut den Seiten zu [Version 8.14](https://wc3maps.com/map/124/Shopping_Maul_8.14) und [5.43](https://www.hiveworkshop.com/threads/shopping-maul-5-40.83468/): Labyrinth aus Läden, Behörden als Gegner, Gewinn als Ziel, Ruhmeshalle, Bank, Bonusrunden, Türme nur gegen Luft oder nur gegen Boden. Wie Geld und Bank dort genau rechnen, steht nirgends. Unsere Regeln dazu sind selbst erdacht.

## Aufbau der Datei

- `<script id="mall-engine">`: alle Regeln als `MallEngine`, ohne DOM. Läuft in Tests und Seite gleich.
- `<script id="mall-text">`: alle Texte DE/EN als `MallText`. Zahlen kommen aus den Regeln.
- Letzter Block: Zeichnen, Bedienung, Dialoge.
- Karte: 17 x 11 Felder. Im Hochformat wird sie gedreht gezeichnet, die Regeln bleiben gleich.
- Speicher: `manualai_malltd_save` (Spielstand zwischen Runden), `manualai_malltd_hall` (Ruhmeshalle), dazu die drei gemeinsamen Schlüssel.

## Balance

`apps/test/malltd.test.mjs` enthält einen Testspieler (`mallBot`). Er sichert ab:

- Labyrinth mit gemischten, ausgebauten Läden gewinnt auf „Normal“ und „Pedantisch“ und bekommt eine Medaille.
- Nur Espresso-Bars im Labyrinth reichen auf „Normal“ nicht.
- Espresso-Bars ohne Labyrinth verlieren vor Runde 15.

Wer Werte in `SHOPS`, `FOES` oder `PLAN` ändert, lässt diese Tests laufen.

## Nicht geprüft

- Die Map-Datei wurde nie geöffnet oder gespielt.
- Kein Test mit echten Menschen und auf echten Handys. Geprüft wurde im Testbrowser in Handygröße.

## Nächste Schritte

- 22.12.2026, Manuel: Begonnenes fertig machen, dann stoppen. Eine zweite Stufe beginnt erst mit neuem Auftrag.
- Offen, Ideen für Claude: Handy im Querformat (die Leiste verdeckt die untere Hälfte der Karte), mehrere Wischschilder in einem Zug setzen, kurze Hinweise in der ersten Partie, Fundstücke zur Auswahl nach den Runden 5, 10 und 15, weitere Karten, Mehrspieler.
- Manuel: auf dem eigenen Handy anspielen und sagen, was stört.
