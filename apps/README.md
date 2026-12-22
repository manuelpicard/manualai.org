# manualAI — Applications Directory (`/apps`)

This directory houses all 10 independent, modular web applications and games created for manualAI. Each subfolder is a fully self-contained application with its own entry point, logic, and styling.

```
apps/
├── pwnd/             # 01. Pond Village Base Builder + quiz/ (quiz battle)
├── mydog/            # 02. Dog Matching (30 questions, 18 breeds)
├── mycat/            # 03. Cat Matching (30 questions, 18 types) + cats&dogs/ (dating profile, in progress)
├── fishroyale/       # 04. Three-Lane Real-Time Card Duel (sea lane + two land lanes)
├── TaubenVSKrähen/   # 05. Urban District Strategy (Pigeons vs. Crows)
├── biomancer/        # 06. Legion TD Adaptation (Bio-lane defense, King reactor & mercenary income)
├── riftvanguard/     # 07. Hero Line Wars Adaptation (Two lanes, three heroes, monster sends vs. computer)
├── malltd/           # 08. Shopping Maul Adaptation (Maze of shops against made-up authorities)
├── citadelwars/      # 09. Castle Fight Adaptation (Troop houses, three peoples, castle vs. castle)
└── celestialarena/   # 10. Angel Arena Adaptation (Heroes, monster camps, item combining & duels vs. a computer rival)
```

---

## The Hub (`/index.html`)

The landing page shows a shelf with ten painted windows, one per app, by day (light) and by night (dark). Everything is inline SVG in `index.html`: scene colours are the CSS variables of `.w-pond`, `.w-dog` and so on, the texts (one line per app) are in `I18N`. `og-image.jpg` in the root is the picture for shared links. A new or strongly changed app needs its window, name and line there. Tests: `apps/test/hub-cards.test.mjs` and the hub part of `apps/test/handy.test.mjs`.

---

## Overview of App Subfolders

### Part 1: Core manualAI Experiences
1. **`pwnd/`**
   - **Type**: Base Builder in a Pond (village, animals, attacks on computer villages)
   - **Entrypoint**: `apps/pwnd/index.html`, quiz battle: `apps/pwnd/quiz/index.html`
   - **Features**: 28×28 grid, 16 buildings plus walls and 3 traps, build times, 7 trainable animals, 12 fox villages, raids on generated computer villages, fox visits while away, weather for attacks, hidden traps, quiz duel against the fox (1,261 questions in 22 categories, block `quiz-questions`, filled from `quizfragen/`), replays, save file. All opponents are played by the computer.
   - **Key Assets**: `pwnd-ai-questions.json` (used by `api/pwnd-question.js`)
   - **Server-authoritative rebuild**: `apps/pwnd/rebuild/` contains the full Node/MySQL game, deterministic engines, migrations, tests, approved plan and AI handoff. It is separate from the static game above. See `apps/pwnd/rebuild/README.md` and `apps/pwnd/rebuild/ai-context/AI_HANDOFF.md`.

2. **`mydog/`**
   - **Type**: Two-Way Pet Matching (Canine)
   - **Entrypoint**: `apps/mydog/index.html`
   - **Legal**: `apps/mydog/legal/privacy.html`, `apps/mydog/legal/impressum.html` (German). Update them whenever stored data or hosting changes.
   - **Features**: 14 everyday + 16 personality questions, two-way match engine ("it suits you" / "you suit it"), 18 breeds with own SVG art, favourites, swipe, share image, resume. Search as a pair (second person on the same phone or by link), compare saved pets, "what if" view for single answers.

3. **`mycat/`**
   - **Type**: Two-Way Pet Matching (Feline)
   - **Entrypoint**: `apps/mycat/index.html`
   - **Legal**: `apps/mycat/legal/privacy.html`, `apps/mycat/legal/impressum.html` (German). Update them whenever stored data or hosting changes.
   - **Features**: Same engine as MyDog with its own questions and 18 cat types, filter chips, optional import of the MyDog personality part. Same pair search, comparison and "what if" view.
   - **`cats&dogs/`**: Page where both results become one dating profile. In progress: no accounts, no server, no real people. Data is handed over only after consent, as aggregated values. Reachable only with a result from MyDog or MyCat, not linked in the hub.

4. **`fishroyale/`**
   - **Type**: Real-Time Three-Lane Card Duel vs. Computer
   - **Entrypoint**: `apps/fishroyale/index.html`
   - **Features**: One sea lane between two land lanes, 24 cards, deck of 8, refilling tide, 5 rivals with their own coasts, a solo league (Open Sea), a daily rule (Tagesflut) and an optional quiz (Flaschenpost) that gives extra starting tide, 2:30 matches with spring tide and storm surge. No accounts, purchases or loot.
   - **Structure**: `<script id="engine">` holds the pure rules without DOM. `apps/test/fishroyale.test.mjs` loads it and plays whole matches.

5. **`TaubenVSKrähen/`**
   - **Type**: Turn-Based Urban Strategy
   - **Entrypoint**: `apps/TaubenVSKrähen/index.html`
   - **Features**: City maps with quarters, water, parks, markets and towers. Two flocks, each with 5 kinds of birds and its own flock power, nests that hatch new birds, fights with an exact forecast. A campaign of 6 maps for pigeons and for crows, free play with 4 levels, bird book, saved game. Single player against the computer.
   - **Structure**: `<script id="engine">` holds the pure rules and the computer player without DOM. `apps/test/tauben.test.mjs` loads it and plays whole matches.

---

### Part 2: Tactical Warcraft III Custom Game Adaptations
6. **`biomancer/`** (Legion TD Adaptation)
   - **Entrypoint**: `apps/biomancer/index.html`
   - **Features**: Two lanes against a computer rival, 12 units in two lines (garden, pond or a mix) with 3 levels, attack and body kinds, arena after waves 5, 10 and 15, mercenary sends, income cycle, reactor core upgrades, 3 difficulty levels, saved game.

7. **`riftvanguard/`** (Hero Line Wars Adaptation)
   - **Entrypoint**: `apps/riftvanguard/index.html`
   - **Features**: Two lanes against a computer opponent that plays by the same rules, three heroes with three spells each, 12 monsters in four tiers, income every 10 s (6 s in short matches), shop, a climb of ten computer rivals with their own styles, short and long matches, running match survives a reload. Phone first.
   - **Rules without DOM**: script block `#rift-engine`, tested headless in `apps/test/riftvanguard.test.mjs`. Background: `docs/ai-context/riftvanguard/`.

8. **`malltd/`** (Shopping Maul Adaptation)
   - **Entrypoint**: `apps/malltd/index.html`
   - **Features**: Free mazing on a 17x11 grid (upright on phones), 6 shops with 3 levels plus wet floor signs, 20 rounds and 3 bonus rounds, bank with interest, saved game and local hall of fame. Rules (`MallEngine`) and texts (`MallText`) sit in their own script blocks and are tested in `apps/test/malltd.test.mjs`. Background: `docs/ai-context/malltd/`.

9. **`citadelwars/`** (Castle Fight Adaptation)
   - **Entrypoint**: `apps/citadelwars/index.html`
   - **Features**: Castle against castle versus a computer opponent. 12 building plots, houses that send out troops on their own, 3 peoples with 5 troops and one special building each, towers, treasury, 3 house levels, one rescue bell per round, 3 difficulty levels, one round or best of three. A running round survives a reload. Phone first.
   - **Rules without DOM**: `<script id="engine">`, tested with whole rounds in `apps/test/citadelwars.test.mjs`. Background and balance script: `docs/ai-context/citadelwars/`.

10. **`celestialarena/`** (Angel Arena Adaptation)
    - **Entrypoint**: `apps/celestialarena/index.html`
    - **Features**: Hero arena against a computer rival: six heroes, a tournament with ten rounds and special rules, free matches, monster camps and a boss, items that combine, tomes, shared lives and scheduled duels. One thumb or keyboard.
    - **Rules**: `<script id="celestial-engine">` holds all rules without DOM access; `apps/test/celestialarena.test.mjs` plays whole matches with it.

---

## Repository-Organisation

Die gemeinsamen Repository-Tests liegen unter `apps/test/`. `apps/test/handy.test.mjs` öffnet den Hub und jede App in einem Testbrowser in Handygröße (360 x 640) und prüft die gemeinsamen Regeln: Breite, Knopf- und Schriftgröße, Sprache, Hell/Dunkel, Ton, Zurück-Link, keine Browser-Dialoge. Was eine App noch nicht erfüllt, steht dort in der Liste `OPEN` und blockiert nicht. Wer es behebt, löscht den Eintrag im selben Pull Request. App-spezifische Regressionstests liegen jeweils im Testordner der betreffenden App, zum Beispiel unter `apps/mycat/test/` und `apps/mydog/test/`.

Die Modell- und Agentenprojekte liegen außerhalb des App-Bereichs unter `AI Models/`. Dort befinden sich `AI Models/Orpheus/` und der reservierte Bereich `AI Models/KIoper/`.

## Handy-Apps
Jede App lässt sich auf dem Handy installieren und startet ohne Netz. Dazu liegen in jedem App-Ordner `manifest.webmanifest`, `sw.js` und `icons/`, und im `<head>` der `index.html` steht ein Block zwischen `handy-app:start` und `handy-app:end`. Alles davon erzeugt `node mobile/build.mjs`. Der Block muss bei Umbauten erhalten bleiben, sonst schlägt `apps/test/handy-apps.test.mjs` fehl. Siehe `mobile/README.md`.

## Standalone Deployment
Every application can be deployed as its own Google AI Studio project simply by setting `apps/<app-name>/index.html` as the root `index.html`. See `STANDALONE_APPS_GUIDE.md` for full instructions.
