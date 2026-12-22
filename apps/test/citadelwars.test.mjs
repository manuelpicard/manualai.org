import { describe, it } from 'node:test';
import assert from 'node:assert';
import fs from 'node:fs';
import path from 'node:path';

// Citadel Dominion: build troop houses, the troops fight on their own, castle against castle.
// The rules live in <script id="engine"> without any DOM access, so whole rounds run here.
const html = fs.readFileSync(path.join(process.cwd(), 'apps', 'citadelwars', 'index.html'), 'utf8');
const engine = html.match(/<script id="engine">([\s\S]*?)<\/script>/);
assert.ok(engine, 'index.html must contain <script id="engine">');
const C = new Function(`${engine[1]}; return CitadelDominion;`)();
const { RULES } = C;

const newRound = (seed = 1, factions = ['wood', 'forge'], extra) => C.create({ seed, factions, extra });
const run = (g, seconds) => { for (let i = 0; i < seconds * 30 && !g.over; i++) C.step(g); };
const rich = (g, side = 0) => { g.sides[side].gold = 1e6; };

/** Plays a whole round. A player is a level name, a bot level object or a function (g, side). */
function play(seed, factions, players, extra) {
  const g = newRound(seed, factions, extra);
  const act = players.map((p, side) => {
    if (typeof p === 'function') return () => p(g, side);
    const bot = C.makeBot(p, seed + side * 5000);
    return () => C.botStep(g, side, bot);
  });
  while (!g.over) {
    for (const side of seed % 2 ? [0, 1] : [1, 0]) act[side]();
    C.step(g);
    g.events.length = 0;
  }
  return g;
}
/** Always the same house, upgrades once all plots are full. */
const only = (kind) => (g, side) => {
  const plots = g.sides[side].plots, free = plots.indexOf(null);
  if (free >= 0) C.build(g, side, kind, free);
  else for (let i = 0; i < plots.length; i++) if (C.upgrade(g, side, i)) break;
};

describe('Citadel Dominion: building', () => {
  it('gives both sides the same plots, mirrored, on their own half', () => {
    assert.strictEqual(C.PLOTS.length, 12);
    for (let i = 0; i < 12; i++) {
      const own = C.spot(0, i), foe = C.spot(1, i);
      assert.ok(own.x < C.MID && foe.x > C.MID);
      assert.deepStrictEqual([foe.x, foe.y], [C.L - own.x, C.W - own.y]);
    }
  });

  it('takes the price, blocks the plot and needs time to build', () => {
    const g = newRound();
    const cost = C.price('shield', 1);
    assert.ok(C.build(g, 0, 'shield', 2));
    assert.strictEqual(g.sides[0].gold, RULES.startGold - cost);
    assert.ok(!C.build(g, 0, 'shield', 2), 'plot is taken');
    run(g, RULES.buildTime - 0.5);
    assert.strictEqual(g.units.length, 0);
    run(g, C.UNITS.shield.every + 1);
    assert.ok(g.units.some((u) => u.kind === 'shield' && u.side === 0));
  });

  it('says why something cannot be built', () => {
    const g = newRound();
    g.sides[0].gold = 0;
    assert.strictEqual(C.refuse(g, 0, 'shield'), 'gold');
    rich(g);
    assert.strictEqual(C.refuse(g, 0, 'horn'), 'backing', 'the special building needs troop houses first');
    C.build(g, 0, 'shield', 0); C.build(g, 0, 'hazel', 1);
    assert.ok(C.build(g, 0, 'horn', 2) && C.build(g, 0, 'vault', 3));
    assert.strictEqual(C.refuse(g, 0, 'horn'), 'one');
    assert.strictEqual(C.refuse(g, 0, 'vault'), 'one');
    for (let i = 0; i < RULES.maxTowers; i++) assert.ok(C.build(g, 0, 'tower', 4 + i));
    assert.strictEqual(C.refuse(g, 0, 'tower'), 'towers');
  });

  it('never builds troops of another people', () => {
    const g = newRound(1, ['wood', 'forge']);
    rich(g);
    assert.ok(!C.build(g, 0, 'cog', 0));
    assert.ok(!C.build(g, 0, 'ember', 0));
  });

  it('upgrades to level 3 and pays back half when torn down', () => {
    const g = newRound();
    rich(g);
    C.build(g, 0, 'shield', 0);
    run(g, RULES.buildTime + 0.1);
    let spent = C.price('shield', 1);
    for (const lvl of [2, 3]) {
      assert.ok(C.upgrade(g, 0, 0), `level ${lvl}`);
      spent += C.price('shield', lvl);
      run(g, RULES.buildTime + 0.1);
    }
    assert.ok(!C.upgrade(g, 0, 0), 'level 3 is the top');
    const before = g.sides[0].gold;
    C.sell(g, 0, 0);
    assert.ok(Math.abs(g.sides[0].gold - before - spent * RULES.refund) <= 1);
    assert.strictEqual(g.sides[0].plots[0], null);
  });
});

describe('Citadel Dominion: gold', () => {
  it('pays both sides every ten seconds, more with houses and a treasury', () => {
    const g = newRound();
    assert.strictEqual(C.income(g, 0), RULES.basePay);
    C.build(g, 0, 'vault', 11);
    run(g, RULES.buildTime + 0.1);
    assert.strictEqual(C.income(g, 0), RULES.basePay + C.HOUSES.vault.pays[1]);
    const gold = g.sides.map((s) => s.gold);
    run(g, RULES.payEvery - RULES.buildTime);
    assert.strictEqual(g.sides[0].gold - gold[0], RULES.basePay + C.HOUSES.vault.pays[1]);
    assert.strictEqual(g.sides[1].gold - gold[1], RULES.basePay);
  });

  it('gives extra gold only to the strongest opponent, and the start page says so', () => {
    assert.ok(!C.LEVELS.calm.extra && !C.LEVELS.steady.extra);
    assert.strictEqual(C.LEVELS.sharp.extra, 1.15);
    assert.match(html, /15 % mehr Gold/);
    assert.match(html, /15% more gold/);
  });
});

describe('Citadel Dominion: fighting', () => {
  it('has a measured value for every pair of troops', () => {
    assert.strictEqual(C.UNIT_IDS.length, 15);
    C.UNIT_IDS.forEach((a, i) => {
      assert.strictEqual(C.DUEL[a].length, 15, a);
      assert.strictEqual(C.DUEL[a][i], 0);
      C.UNIT_IDS.forEach((b, j) => assert.strictEqual(C.DUEL[a][j] + C.DUEL[b][i], 0, `${a}/${b}`));
    });
  });

  it('gives every troop someone it beats and someone it fears', () => {
    for (const id of C.UNIT_IDS) {
      assert.ok(Math.max(...C.DUEL[id]) >= 4, `${id} beats nobody`);
      assert.ok(Math.min(...C.DUEL[id]) <= -4, `${id} fears nobody`);
    }
  });

  it('keeps blades and siege weapons away from flyers', () => {
    const g = newRound();
    C.spawn(g, 0, 'shield', 1, 400, 260);
    C.spawn(g, 1, 'balloon', 1, 420, 260);
    const flyer = g.units[1];
    run(g, 4);
    assert.strictEqual(flyer.hp, flyer.max);
  });

  it('rings the bell once and clears only the own half', () => {
    const g = newRound();
    C.spawn(g, 1, 'cog', 1, C.MID - 100, 200);
    C.spawn(g, 1, 'cog', 1, C.MID + 100, 200);
    C.spawn(g, 0, 'shield', 1, C.MID - 100, 300);
    assert.strictEqual(C.ring(g, 0), 1, 'one enemy stood on the own half');
    C.step(g);
    assert.deepStrictEqual(g.units.map((u) => [u.side, u.kind]), [[1, 'cog'], [0, 'shield']]);
    assert.strictEqual(C.ring(g, 0), -1, 'only once per round');
  });

  it('ends when a castle falls, and by comparing castles when time runs out', () => {
    const g = newRound();
    g.sides[1].castle.hp = 1;
    C.spawn(g, 0, 'shield', 1, C.L - 120, 260);
    run(g, 20);
    assert.deepStrictEqual([g.over, g.winner], [true, 0]);

    const late = newRound();
    late.sides[0].castle.hp -= 500;
    late.t = RULES.end - 1;
    run(late, 3);
    assert.deepStrictEqual([late.over, late.winner, late.reason], [true, 1, 'time']);
  });
});

describe('Citadel Dominion: whole rounds', () => {
  it('ends every round between all peoples before time runs out', () => {
    let seed = 0;
    for (const a of C.FACTION_IDS) for (const b of C.FACTION_IDS) {
      const g = play(++seed, [a, b], ['steady', 'steady']);
      assert.strictEqual(g.reason === 'time', false, `${a} against ${b} timed out`);
      assert.ok(g.t > 60, `${a} against ${b} was over after ${Math.round(g.t)} s`);
    }
  });

  it('plays the same round again with the same seed', () => {
    const [a, b] = [play(7, ['moor', 'wood'], ['steady', 'sharp']), play(7, ['moor', 'wood'], ['steady', 'sharp'])];
    assert.deepStrictEqual([a.t, a.winner, a.sides[0].slain], [b.t, b.winner, b.sides[0].slain]);
  });

  it('orders the three opponents by strength', () => {
    const wins = (strong, weak, n) => {
      let w = 0;
      for (let s = 1; s <= n; s++) if (play(s, [C.FACTION_IDS[s % 3], C.FACTION_IDS[(s >> 1) % 3]], [strong, weak], [C.LEVELS[strong].extra || 1, 1]).winner === 0) w++;
      return w;
    };
    assert.ok(wins('steady', 'calm', 12) >= 9);
    assert.ok(wins('sharp', 'steady', 20) >= 12);
  });

  it('does not reward building only one kind of troop', () => {
    for (const faction of C.FACTION_IDS) for (const kind of C.FACTIONS[faction].troops) {
      let w = 0;
      for (let s = 1; s <= 3; s++) if (play(s, [faction, C.FACTION_IDS[s - 1]], [only(kind), 'steady']).winner === 0) w++;
      assert.ok(w < 3, `only ${kind} wins every time`);
    }
  });

  it('can be saved in the middle and played on', () => {
    const g = newRound(5, ['forge', 'moor']);
    const bots = [C.makeBot('steady', 1), C.makeBot('steady', 2)];
    for (let i = 0; i < 30 * 70; i++) { C.botStep(g, 0, bots[0]); C.botStep(g, 1, bots[1]); C.step(g); g.events.length = 0; }
    const copy = C.unpack(C.pack(g));
    assert.strictEqual(copy.t, g.t);
    assert.deepStrictEqual(copy.sides.map((s) => [s.gold, s.bell, s.plots.map((b) => b && [b.kind, b.lvl])]), g.sides.map((s) => [s.gold, s.bell, s.plots.map((b) => b && [b.kind, b.lvl])]));
    assert.strictEqual(copy.units.length, g.units.length);
    while (!copy.over) { C.botStep(copy, 0, bots[0]); C.botStep(copy, 1, bots[1]); C.step(copy); copy.events.length = 0; }
    assert.ok([0, 1, -1].includes(copy.winner));
    assert.throws(() => C.unpack('{"sides":[]}'), 'broken data is refused');
  });
});

describe('Citadel Dominion: page', () => {
  const ui = html.slice(html.indexOf(engine[0]) + engine[0].length);

  it('has the same text keys in German and English', () => {
    const block = ui.match(/var T = (\{[\s\S]*?\n {4}\});/);
    const T = new Function(`return ${block[1]};`)();
    assert.deepStrictEqual(Object.keys(T.de).sort(), Object.keys(T.en).sort());
    for (const lang of ['de', 'en']) for (const [key, value] of Object.entries(T[lang])) assert.ok(value.length, `${lang}.${key} is empty`);
    const used = new Set([...html.matchAll(/data-t(?:-aria)?="(\w+)"/g)].map((m) => m[1]));
    for (const key of used) assert.ok(T.de[key], `text ${key} is missing`);
  });

  it('names and describes every troop and building in both languages', () => {
    const NAME = new Function(`return ${ui.match(/var NAME = (\{[\s\S]*?\n {4}\});/)[1]};`)();
    for (const id of [...C.UNIT_IDS, ...Object.keys(C.HOUSES)]) for (const lang of ['de', 'en']) assert.strictEqual(NAME[id][lang].length, 2, `${id} ${lang}`);
  });

  it('keeps to its own page: no browser dialogs, no foreign files, no other names', () => {
    assert.doesNotMatch(html, /\b(alert|confirm|prompt)\(/);
    assert.doesNotMatch(html.replace(/http:\/\/www\.w3\.org\/\S+/g, ''), /(?:src|href)=["'](?:https?:)?\/\//);
    assert.doesNotMatch(html, /Warcraft|Blizzard|Castle Fight|Castle Wars/i);
  });
});
