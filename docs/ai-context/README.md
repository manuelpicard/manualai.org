# KI-Kontext

Dieser Ordner enthält dauerhaft relevante Projekt- und Gesprächskontexte für spätere KI-Sitzungen.

## Dateien

- [`conversation-2026-10.md`](conversation-2026-10.md) — sichtbarer Gesprächsverlauf vom 2026-10-02 bis zum Export am 2026-10-10, einschließlich Designentscheidungen, Domain-/Deployment-Status und Repository-Synchronisierung.
- [`mydog/2026-10-10-conversation.md`](mydog/2026-10-10-conversation.md) — bereinigter MyDog-/MyCat-Handoff mit Nutzerentscheidungen, historischem PWA-/Play-Stand und dem aktuellen `apps/mydog`-Repositorypfad. Nachtrag vom 22.12.2026: Haustier-Matching, Rechenweg und Vorstufe der Dating-App.
- [`pwnd/2026-10-10-conversation.md`](pwnd/2026-10-10-conversation.md) — separater pwnd-Projektkontext.
- [`pwnd/2026-12-22-aufbauspiel.md`](pwnd/2026-12-22-aufbauspiel.md) — Umbau zum Aufbauspiel am Teich: Entscheidungen, Aufbau, Balance. Gilt vor dem älteren pwnd-Kontext.
- [`pwnd/live-playtest-2026-10-02/conversation.md`](pwnd/live-playtest-2026-10-02/conversation.md) und [`pwnd/live-playtest-2026-10-02/report.md`](pwnd/live-playtest-2026-10-02/report.md) — Gesprächsarchiv und vollständiger historischer Live-Testbericht zu freiem Quiz, Fuchsduell, Teich und Speichern; getestet gegen Commit `6188851`, daher nicht ungeprüft auf den heutigen Neuaufbau übertragen.
- [`tauben-vs-kraehen/2026-10-10-conversation.md`](tauben-vs-kraehen/2026-10-10-conversation.md) — vollständiger sichtbarer Kontext zur Prüfung, Fehleranalyse und Synchronisierung von „Pigeons & Crows“.
- [`tauben-vs-kraehen/2026-12-22-stadtspiel.md`](tauben-vs-kraehen/2026-12-22-stadtspiel.md) — Umbau zum Stadtspiel: Entscheidungen, Regeln, Aufbau, Balance, Quellen. Gilt vor dem älteren Kontext.
- [`fishroyale/2026-10-10-conversation.md`](fishroyale/2026-10-10-conversation.md) — übernommener Fish-Royale-/pwnd-Kontext mit den wörtlich erhaltenen Anforderungen und der aktuellen Fokuskorrektur.
- [`fishroyale/2026-12-22-echtzeit-drei-bahnen.md`](fishroyale/2026-12-22-echtzeit-drei-bahnen.md) — Umbau zum Echtzeit-Kartenduell mit drei Bahnen: Entscheidungen, Aufbau, Balance, Quellen. Gilt vor dem älteren Fish-Royale-Kontext.
- [`quizfragen/2026-12-22-fragendatenbank.md`](quizfragen/2026-12-22-fragendatenbank.md) — gemeinsame Fragendatenbank für die Quizteile von pwnd und Fish Royale: Entscheidungen, Prüfung, Lücken.
- [`fishroyale/2026-10-10-conversation.json`](fishroyale/2026-10-10-conversation.json) — maschinenlesbares Manifest zum Fish-Royale-/pwnd-Kontext.
- [`celestialarena/2026-12-22-heldenarena.md`](celestialarena/2026-12-22-heldenarena.md) — Umbau von Celestial Colosseum zur Heldenarena gegen einen Computer-Rivalen: Entscheidungen, Regeln, Aufbau, Balance.
- [`biomancer/2026-12-22-legion-td.md`](biomancer/2026-12-22-legion-td.md) — Umbau von Biomancer nach dem Vorbild Legion TD: Entscheidungen, Aufbau der Datei, Balance, offene Punkte.
- [`riftvanguard/2026-12-22-hero-line-wars.md`](riftvanguard/2026-12-22-hero-line-wars.md) — Umbau von Rift Vanguard nach dem Vorbild Hero Line Wars: Entscheidungen, Aufbau der Datei, Balance, offene Punkte.
- [`handy-apps/2026-12-22-handy-apps.md`](handy-apps/2026-12-22-handy-apps.md) — alle zehn Apps als Handy-Apps: gewählter Weg, Store-Regeln und Kosten, Risiken, nächste Schritte.
- [`malltd/2026-12-22-shopping-maul.md`](malltd/2026-12-22-shopping-maul.md) — MegaMall Rush nach der Vorlage Shopping Maul: Entscheidungen, Aufbau, Balance, offene Punkte.
- [`citadelwars/2026-12-22-castle-fight.md`](citadelwars/2026-12-22-castle-fight.md) — Umbau von Citadel Dominion nach dem Vorbild Castle Fight: Entscheidungen, Aufbau der Datei, Balance, offene Punkte. Messskript: [`citadelwars/balance.mjs`](citadelwars/balance.mjs).

## Verwendung durch zukünftige KI-Sitzungen

1. Zuerst diesen Ordner und die Gesprächschronik lesen.
2. Danach den aktuellen `main`-Stand prüfen; die Chronik kann älter sein als der Code.
3. Keine früheren Designentscheidungen als unveränderliche Vorgaben behandeln, wenn der aktuelle Code oder der Nutzer etwas Neues vorgibt.
4. Interne Prompts, Zugangsdaten und private Tooldaten gehören nicht in diesen Ordner.

Die einzelnen Archive nennen ihren jeweiligen Repository-Stand beim Export. Der aktuelle Code auf `main` ist immer maßgeblich.
