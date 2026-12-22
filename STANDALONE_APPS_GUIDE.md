# manualAI — Standalone Google AI Studio App Creation Guide

In Google AI Studio, every applet is an independent workspace with its own dedicated sandbox container and live URL. Applets are created at the account level through the Google AI Studio interface.

All 10 apps are neatly organized into the `/apps` directory. Below is the directory map and quick setup instructions for launching any of the manualAI experiences as its own standalone Google AI Studio app.

---

## Part 1: Core manualAI Experiences

### 1. pwnd (Pond Village Base Builder)
- **Directory**: `/apps/pwnd/`
- **Main Files**:
  - `apps/pwnd/index.html`: The whole base builder: rules (`pwnd-engine`), texts, canvas art, sound and UI.
  - `apps/pwnd/quiz/index.html`: The earlier quiz battle as its own page, linked from the game menu.
  - `apps/pwnd/pwnd-ai-questions.json`: Local question and scenario bank.
  - `api/pwnd-question.js`: Backend handler for adaptive dynamic questions.
- **Server-authoritative rebuild:** `apps/pwnd/rebuild/` contains the newer Node/Express + MySQL game, its deterministic battle/progression engine, migrations, tests, and AI handoff documents. It is not a static-only app: GitHub Pages cannot run its API, OAuth callback, or database. See `apps/pwnd/rebuild/README.md` before hosting it; keep the static game as the default page until a Node backend is configured.
- **Standalone Launch in Google AI Studio**:
  1. Click **Create App** in Google AI Studio.
  2. Set `index.html` as the root entry point (copy `/apps/pwnd/index.html` to root `/index.html`).
  3. Optional: copy `/apps/pwnd/quiz/` to `/pwnd/quiz/` so that the quiz link in the menu works.

---

### 2. MyDog (Dog Matching)
- **Directory**: `/apps/mydog/`
- **Main Files**:
  - `apps/mydog/index.html`: Self-contained test (30 questions), two-way match engine, 18 breeds with own SVG art, audio synthesizer.
- **Standalone Launch in Google AI Studio**:
  1. Click **Create App** in Google AI Studio.
  2. Copy `/apps/mydog/index.html` directly as the root `/index.html`.
  3. Fully functional as a zero-dependency static app or with Node/Express.

---

### 3. MyCat (Cat Matching)
- **Directory**: `/apps/mycat/`
- **Main Files**:
  - `apps/mycat/index.html`: Self-contained test (30 questions), two-way match engine, 18 cat types with own SVG art, audio synthesizer.
  - `apps/mycat/cats&dogs/index.html`: Joint dating profile page for MyDog and MyCat (in progress, reads `manualai_catsdogs_v1` from localStorage). URL: `/mycat/cats%26dogs/`.
- **Standalone Launch in Google AI Studio**:
  1. Click **Create App** in Google AI Studio.
  2. Copy `/apps/mycat/index.html` as the root `/index.html`.
  3. Operates standalone in browser with zero external runtime dependencies.

---

### 4. Fish Royale (Three-Lane Real-Time Card Duel)
- **Directory**: `/apps/fishroyale/`
- **Main Files**:
  - `apps/fishroyale/index.html`: Real-time card duel on three lanes (sea in the middle, land outside): rules engine, computer rivals, canvas art, deck page, and sound synthesis.
- **Standalone Launch in Google AI Studio**:
  1. Click **Create App** in Google AI Studio.
  2. Copy `/apps/fishroyale/index.html` as the root `/index.html`.
  3. Runs entirely in the client. Deck, beaten rivals, sea miles and daily wins are kept in localStorage (`fishroyale_save`).

---

### 5. TaubenVSKrähen (Pigeons vs. Crows Urban Strategy)
- **Directory**: `/apps/TaubenVSKrähen/`
- **Main Files**:
  - `apps/TaubenVSKrähen/index.html`: Tactical territory grid, turn timer, AI opponent, procedural sound effects.
  - `apps/TaubenVSKrähen/favicon.png`: Dedicated retro bird badge.
- **Standalone Launch in Google AI Studio**:
  1. Click **Create App** in Google AI Studio.
  2. Copy `/apps/TaubenVSKrähen/index.html` as the root `/index.html` and copy `favicon.png`.
  3. Runs immediately without build steps or complex configurations.

---

## Part 2: Adapted Warcraft 3 Custom Games

### 6. Biomancer Garrison (Legion TD Adaptation)
- **Directory**: `/apps/biomancer/`
- **Main Files**:
  - `apps/biomancer/index.html`: Full game: `<script id="engine">` holds the rules without any page access (tested by `apps/test/biomancer.test.mjs`), `<script id="page">` draws and handles input. Two lanes against a computer rival, 6 units with 3 levels, 15 waves plus overtime, mercenaries, reactor core.
- **Standalone Launch in Google AI Studio**:
  1. Click **Create App** in Google AI Studio.
  2. Copy `/apps/biomancer/index.html` as the root `/index.html`.
  3. Run preview — the game runs 100% self-contained.

---

### 7. Rift Vanguard (Hero Line Wars Adaptation)
- **Directory**: `/apps/riftvanguard/`
- **Main Files**:
  - `apps/riftvanguard/index.html`: Three script blocks: `#rift-engine` (rules, no DOM), `#rift-art` (all figures drawn in code), `#rift-ui` (texts DE/EN, drawing, sound, input). Tap or arrow keys to move, Q/W/E spells, R seal, H potion, 1-3 send monsters, T next tier, 5-8 equipment.
- **Standalone Launch in Google AI Studio**:
  1. Click **Create App** in Google AI Studio.
  2. Copy `/apps/riftvanguard/index.html` as the root `/index.html`.
  3. Run preview — zero build tools needed.

---

### 8. MegaMall Rush (Shopping Maul Adaptation)
- **Directory**: `/apps/malltd/`
- **Main Files**:
  - `apps/malltd/index.html`: 17x11 mazing grid with live pathfinding, 6 upgradable shops plus wet floor signs, 20 rounds of made-up authorities, 3 bonus rounds, paying customers, bank and local hall of fame.
- **Standalone Launch in Google AI Studio**:
  1. Click **Create App** in Google AI Studio.
  2. Copy `/apps/malltd/index.html` as the root `/index.html`.
  3. Run preview.

---

### 9. Citadel Dominion (Castle Wars Adaptation)
- **Directory**: `/apps/citadelwars/`
- **Main Files**:
  - `apps/citadelwars/index.html`: Left vs. Right castle battlefield, 4 production barracks (Iron Guard, Falcon Archers, Gryphons, Catapults), 12-second wave pulse, commander tactical spells (Meteor, Aegis Shield, Haste Aura).
- **Standalone Launch in Google AI Studio**:
  1. Click **Create App** in Google AI Studio.
  2. Copy `/apps/citadelwars/index.html` as the root `/index.html`.
  3. Run preview.

---

### 10. Celestial Colosseum (Angel Arena Adaptation)
- **Directory**: `/apps/celestialarena/`
- **Main Files**:
  - `apps/celestialarena/index.html`: Hero arena against a computer rival. Three heroes with three abilities each, monster camps that fight back, a boss, items that combine, tomes, lives and a duel about every 95 seconds. Playable with one thumb in portrait or with a keyboard. An open match is kept in localStorage.
- **Standalone Launch in Google AI Studio**:
  1. Click **Create App** in Google AI Studio.
  2. Copy `/apps/celestialarena/index.html` as the root `/index.html`.
  3. Run preview.

---

## Summary Table

| App | Subfolder | Category | Original Source / Theme |
|---|---|---|---|
| **pwnd** | `/apps/pwnd/` | Base Builder | Pond Village, Quiz Battle on its own page |
| **MyDog** | `/apps/mydog/` | Pet Matching | 30 Questions, 18 Dogs |
| **MyCat** | `/apps/mycat/` | Pet Matching | 30 Questions, 18 Cat Types |
| **Fish Royale** | `/apps/fishroyale/` | Real-Time Card Duel | Three Lanes: Sea and Land |
| **TaubenVSKrähen** | `/apps/TaubenVSKrähen/` | Board Tactics | Park District Conquest |
| **Biomancer Garrison** | `/apps/biomancer/` | Tactical TD | Legion TD |
| **Rift Vanguard** | `/apps/riftvanguard/` | Action Line Wars | Hero Line Wars |
| **MegaMall Rush** | `/apps/malltd/` | Open Mazing TD | Shopping Maul |
| **Citadel Dominion** | `/apps/citadelwars/` | Auto-Battler Clash | Castle Wars |
| **Celestial Colosseum** | `/apps/celestialarena/` | Hero Arena | Angel Arena |
