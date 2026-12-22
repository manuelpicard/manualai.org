import { describe, it } from 'node:test';
import assert from 'node:assert';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

// The rules live in <script id="engine"> and need no page, so they run here as they are.
const html = fs.readFileSync(path.join(process.cwd(), 'apps', 'biomancer', 'index.html'), 'utf8');
const script = (id) => html.match(new RegExp(`<script id="${id}">([\\s\\S]*?)</script>`))[1];
const E = vm.runInThisContext(`${script('engine')};BioEngine`);

const ME = 0;
const FOE = 1;

/** Runs the current wave to its end. `watch` sees the game after every step. */
function fight(g, watch) {
  E.startWave(g);
  let seconds = 0;
  while (g.phase === 'battle') {
    E.step(g, E.STEP);
    seconds += E.STEP;
    if (watch) watch(g);
    g.events.length = 0;
    assert.ok(seconds < 300, 'a battle must come to an end');
  }
  return seconds;
}

/** A game with plenty of gold and a solid wall on both lanes. */
function richGame(level = 'normal') {
  const g = E.newGame(level, 42);
  for (const side of [ME, FOE]) {
    g.sides[side].gold = 5000;
    g.sides[side].essence = 5000;
    for (let c = 2; c <= 6; c++) E.build(g, side, 'chitin', c, 1);
  }
  return g;
}

function playComputers(levels, seed) {
  const g = E.newGame('normal', seed);
  while (g.phase !== 'over') {
    for (const side of [ME, FOE]) {
      g.level = levels[side];
      E.planNow(g, side);
    }
    fight(g);
    assert.ok(g.wave < 40, 'a game must come to an end');
  }
  return g;
}

describe('Biomancer: waves', () => {
  it('ends a wave only when every creature has appeared and is gone, and pays income only then', () => {
    const g = E.newGame('normal', 1);
    E.build(g, ME, 'chitin', 4, 1);
    E.build(g, FOE, 'chitin', 4, 1);
    const gold = g.sides[ME].gold;
    E.startWave(g);
    for (let i = 0; i < 30; i++) E.step(g, E.STEP);
    assert.strictEqual(g.phase, 'battle');
    assert.strictEqual(g.wave, 1);
    assert.ok(g.sides[ME].spawn.length > 0, 'more creatures are still to come');
    assert.strictEqual(g.sides[ME].gold, gold);
    while (g.phase === 'battle') E.step(g, E.STEP);
    assert.strictEqual(g.wave, 2);
    assert.ok(g.sides[ME].gold >= gold + g.sides[ME].income);
  });

  it('puts all units back in place after a wave, the fallen included', () => {
    const g = richGame();
    const thorn = E.build(g, ME, 'thorn', 4, 0);
    let fell = false;
    fight(g, () => {
      const f = g.sides[ME].fighters.find((x) => x.unit === thorn.id);
      if (f) f.hp = Math.min(f.hp, 1);
      if (g.phase === 'battle' && !g.sides[ME].fighters.some((f) => f.unit === thorn.id)) fell = true;
    });
    assert.ok(fell, 'the unit in front should fall in this setup');
    assert.strictEqual(g.sides[ME].units.length, 6);
    E.startWave(g);
    const again = g.sides[ME].fighters.find((f) => f.unit === thorn.id);
    assert.strictEqual(again.hp, again.maxHp);
  });

  it('gives both lanes the same swarm at the same places', () => {
    const g = E.newGame('normal', 7);
    E.startWave(g);
    const list = (s) => s.spawn.map((x) => [x.t, x.x, x.def.hp]);
    assert.deepStrictEqual(list(g.sides[ME]), list(g.sides[FOE]));
  });

  it('starts nothing outside the build phase', () => {
    const g = richGame();
    E.startWave(g);
    assert.strictEqual(E.startWave(g), false);
    assert.strictEqual(E.build(g, ME, 'thorn', 0, 0), null);
    assert.strictEqual(E.buyWorker(g, ME), false);
    assert.strictEqual(E.send(g, ME, 'scout'), false);
  });
});

describe('Biomancer: mercenaries and economy', () => {
  it('sends mercenaries into the other lane and raises the own income', () => {
    const g = richGame();
    const income = g.sides[ME].income;
    assert.ok(E.send(g, ME, 'goliath'));
    assert.strictEqual(g.sides[ME].income, income + E.SENDS.goliath.income);
    E.startWave(g);
    const guests = (side) => g.sides[side].spawn.filter((x) => x.def.kind === 'send').length;
    assert.strictEqual(guests(FOE), 1);
    assert.strictEqual(guests(ME), 0);
  });

  it('takes a mercenary back without any loss before the wave starts', () => {
    const g = richGame();
    const { income, essence } = g.sides[ME];
    E.send(g, ME, 'behemoth');
    E.unsend(g, ME, 0);
    assert.strictEqual(g.sides[ME].income, income);
    assert.strictEqual(g.sides[ME].essence, essence);
    assert.strictEqual(g.sides[ME].queue.length, 0);
  });

  it('pays more income per essence for cheap mercenaries than for strong ones', () => {
    const rate = E.SEND_KEYS.map((k) => E.SENDS[k].income / E.SENDS[k].cost);
    for (let i = 1; i < rate.length; i++) assert.ok(rate[i] < rate[i - 1]);
  });

  it('returns the full price in the same round and 70 % later', () => {
    const g = richGame();
    const unit = E.build(g, ME, 'spore', 0, 5);
    assert.ok(E.upgrade(g, ME, unit.id));
    const paid = E.UNITS.spore.cost + E.UNITS.spore.cost;
    assert.strictEqual(E.sellValue(unit), paid);
    fight(g);
    assert.strictEqual(E.sellValue(unit), Math.floor(paid * 0.7));
    const gold = g.sides[ME].gold;
    E.sell(g, ME, unit.id);
    assert.strictEqual(g.sides[ME].gold, gold + Math.floor(paid * 0.7));
  });

  it('never lets a side spend more than it has', () => {
    const g = E.newGame('normal', 3);
    g.sides[ME].gold = 49;
    g.sides[ME].essence = 19;
    assert.strictEqual(E.build(g, ME, 'thorn', 0, 0), null);
    assert.strictEqual(E.buyWorker(g, ME), false);
    assert.strictEqual(E.send(g, ME, 'scout'), false);
    assert.strictEqual(E.upgradeCore(g, ME, 'attack'), false);
  });

  it('gives half the bounty of a leak to the rival', () => {
    const g = E.newGame('normal', 5);
    for (let c = 2; c <= 6; c++) { g.sides[FOE].gold = 999; E.build(g, FOE, 'chitin', c, 1); }
    fight(g);
    assert.ok(g.sides[ME].stats.leaks > 0);
    assert.ok(g.sides[FOE].stats.bonus > 0);
  });
});

describe('Biomancer: reactor core', () => {
  it('shoots back and can be upgraded in all three ways', () => {
    const g = E.newGame('normal', 9);
    let beam = false;
    g.sides[ME].essence = 500;
    const income = g.sides[ME].income;
    const max = E.coreMax(g.sides[ME].core);
    const regen = E.coreRegen(g.sides[ME].core);
    for (const what of ['attack', 'armor', 'regen']) assert.ok(E.upgradeCore(g, ME, what));
    assert.ok(E.coreMax(g.sides[ME].core) > max);
    assert.ok(E.coreRegen(g.sides[ME].core) > regen);
    assert.ok(g.sides[ME].income > income);
    fight(g, () => { if (g.events.some((e) => e.k === 'beam' && e.core && e.side === ME)) beam = true; });
    assert.ok(beam);
  });

  it('ends the game when a core falls', () => {
    const g = E.newGame('normal', 11);
    for (let c = 2; c <= 6; c++) { g.sides[FOE].gold = 999; E.build(g, FOE, 'chitin', c, 1); }
    g.sides[ME].core.hp = 1;
    fight(g);
    assert.strictEqual(g.phase, 'over');
    assert.strictEqual(g.winner, FOE);
  });
});

describe('Biomancer: every ability on the cards really works', () => {
  /** One unit against one tame, sturdy creature (and friends of it). */
  function duel(type, setup) {
    const g = E.newGame('normal', 21);
    g.sides[ME].gold = 9999;
    E.build(g, ME, type, 4, 2);
    if (setup) setup(g);
    E.startWave(g);
    const s = g.sides[ME];
    s.spawn = s.spawn.slice(0, 3);
    s.spawn.forEach((x, i) => { x.t = 0; x.x = 160 + i * 20; x.def = { ...x.def, hp: 5000, dmg: 1 }; });
    return { g, s };
  }
  const run = (g, seconds, see) => {
    for (let t = 0; t < seconds; t += E.STEP) { E.step(g, E.STEP); if (see) see(); g.events.length = 0; }
  };

  it('Thorn Warden: attackers in melee hurt themselves', () => {
    const { g, s } = duel('thorn');
    run(g, 1.5);
    s.fighters[0].dmg = 0;
    s.creeps.forEach((c) => { c.dmg = 40; });
    s.fighters[0].hp = s.fighters[0].maxHp = 1e6;
    const before = s.creeps.reduce((a, c) => a + c.hp, 0);
    run(g, 5);
    assert.ok(s.creeps.reduce((a, c) => a + c.hp, 0) < before);
  });

  it('Spore Spitter: poison keeps hurting after the hit', () => {
    const { g, s } = duel('spore');
    run(g, 6, () => {});
    const victim = s.creeps.find((c) => c.poisonTime > 0);
    assert.ok(victim, 'someone is poisoned');
    s.fighters.length = 0;
    s.shots.length = 0;
    const hp = victim.hp;
    run(g, 0.5);
    assert.ok(victim.hp < hp);
  });

  it('Needle Vine: a shot reaches a second enemy', () => {
    const { g } = duel('needle');
    let seen = false;
    run(g, 6, () => { if (g.events.some((e) => e.k === 'beam' && !e.core && e.side === ME)) seen = true; });
    assert.ok(seen);
  });

  it('Chitin Colossus: one blow hurts several enemies', () => {
    const { g, s } = duel('chitin');
    run(g, 8);
    assert.ok(s.creeps.filter((c) => c.hp < c.maxHp).length >= 2);
  });

  it('Mending Moss: heals the injured next to it', () => {
    const { g, s } = duel('moss', (game) => { E.build(game, ME, 'chitin', 4, 1); });
    const hurt = s.fighters.find((f) => f.type === 'chitin');
    s.spawn.forEach((x) => { x.t = 99; });
    hurt.hp = 100;
    run(g, 2);
    assert.ok(hurt.hp > 100);
  });

  it('Acid Hydra: enemies in the aura take more damage', () => {
    const { g, s } = duel('hydra');
    let weak = false;
    run(g, 6, () => { if (s.creeps.some((c) => c.weak > 0)) weak = true; });
    assert.ok(weak);
    assert.ok(E.ABILITY.aura.weaken > 1);
  });

  it('every attack has exactly one strong and one weak match', () => {
    for (const row of Object.values(E.DAMAGE)) {
      const v = Object.values(row);
      assert.strictEqual(v.filter((x) => x > 1).length, 1);
      assert.strictEqual(v.filter((x) => x < 1).length, 1);
    }
  });
});

describe('Biomancer: computer opponent', () => {
  it('pays for everything it builds', () => {
    for (const level of ['easy', 'normal', 'hard']) {
      const g = E.newGame(level, 77);
      E.planNow(g, FOE);
      const s = g.sides[FOE];
      const units = s.units.reduce((a, u) => a + u.paid, 0);
      assert.ok(s.gold >= 0 && s.essence >= 0);
      assert.strictEqual(s.gold + units + (s.workers > 1 ? 50 : 0) + (s.workers > 2 ? 60 : 0), 250, level);
      assert.ok(s.units.length > 0, `${level} builds something`);
    }
  });

  it('does not react to mercenaries that are being sent right now', () => {
    const plan = (sends) => {
      const g = E.newGame('hard', 5);
      g.sides[ME].essence = 400;
      sends.forEach((k) => E.send(g, ME, k));
      E.planNow(g, FOE);
      return JSON.stringify([g.sides[FOE].units, g.sides[FOE].queue, g.sides[FOE].workers]);
    };
    assert.strictEqual(plan([]), plan(['behemoth', 'behemoth']));
  });

  it('beats somebody who never builds, on every level', () => {
    for (const level of ['easy', 'normal', 'hard']) {
      const g = E.newGame(level, 19);
      while (g.phase !== 'over') { E.planNow(g, FOE); fight(g); }
      assert.strictEqual(g.winner, FOE, level);
    }
  });

  it('is stronger on hard than on easy', () => {
    const wins = [1, 2, 3].filter((seed) => playComputers(['hard', 'easy'], seed).winner === ME).length;
    assert.ok(wins >= 2, `hard won ${wins} of 3`);
  });
});

describe('Biomancer: page', () => {
  const page = script('page');

  it('needs nothing from other servers', () => {
    assert.doesNotMatch(html, /(src|href)=["']https?:/i);
    assert.doesNotMatch(html, /@import|fetch\(|XMLHttpRequest/);
  });

  it('has the same texts in German and English', () => {
    const at = page.indexOf('var I18N = ');
    const source = page.slice(at + 11, page.indexOf('function t()', at));
    const I18N = new Function(`return ${source.trim().replace(/;$/, '')}`)();
    const shape = (o) => (Array.isArray(o) ? o.map(shape) : o && typeof o === 'object'
      ? Object.fromEntries(Object.keys(o).sort().map((k) => [k, shape(o[k])])) : typeof o);
    assert.deepStrictEqual(shape(I18N.de), shape(I18N.en));
    for (const lang of ['de', 'en']) {
      assert.deepStrictEqual(Object.keys(I18N[lang].units).sort(), [...E.UNIT_KEYS].sort());
      assert.deepStrictEqual(Object.keys(I18N[lang].sends).sort(), [...E.SEND_KEYS].sort());
      assert.strictEqual(I18N[lang].waves.length, E.MAX_WAVES);
      for (const m of html.matchAll(/data-i18n(?:-aria)?="(\w+)"/g)) assert.ok(I18N[lang][m[1]], `${lang}: ${m[1]}`);
    }
  });
});
