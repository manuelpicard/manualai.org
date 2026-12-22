import { describe, it } from 'node:test';
import assert from 'node:assert';
import fs from 'node:fs';
import path from 'node:path';

// Rules of Celestial Colosseum. The engine block in index.html has no DOM access,
// so these tests run it directly and even play whole matches.
const html = fs.readFileSync(path.join(process.cwd(), 'apps', 'celestialarena', 'index.html'), 'utf8');
const block = html.match(/<script id="celestial-engine">([\s\S]*?)<\/script>/);
assert.ok(block, 'index.html must contain the engine block');
const E = new Function(`${block[1]}; return CelestialEngine;`)();
const DT = 1 / 30;

function match(options = {}) {
  return E.createMatch({ hero: 'ilvar', rival: 'sira', rivalAi: false, seed: 11, ...options });
}
function run(state, seconds, until) {
  const seen = [];
  for (let i = 0; i < seconds / DT && state.phase !== 'over'; i++) {
    E.step(state, DT);
    seen.push(...state.events.map((e) => ({ ...e })));
    if (until && until(state)) break;
  }
  return seen;
}
// Puts the player next to a camp of the given tier.
function visit(state, tier, gap = 60) {
  const camp = state.camps.find((c) => c.tier === tier);
  const hero = state.heroes[0];
  hero.x = camp.x - gap;
  hero.y = camp.y;
  return camp;
}

describe('Celestial Colosseum: combat', () => {
  it('attacks need reach: nothing is hurt from across the map', () => {
    const s = match();
    const before = s.monsters.reduce((sum, m) => sum + m.hp, 0);
    E.learn(s, 0, 'q');
    assert.strictEqual(E.cast(s, 0, 'q'), 'target');
    E.orderAttack(s, 0, s.monsters.find((m) => m.type === 'ram').uid);
    run(s, 1);
    assert.strictEqual(s.monsters.reduce((sum, m) => sum + m.hp, 0), before);
  });

  it('attacks have a pause between two strikes', () => {
    const s = match();
    const target = s.monsters.find((m) => m.type === 'ram');
    target.hp = target.maxHp = 1e6;
    s.heroes[0].hp = 1e6;
    s.heroes[0].x = target.x - 30;
    s.heroes[0].y = target.y;
    E.orderAttack(s, 0, target.uid);
    const strikes = run(s, 10).filter((e) => e.type === 'swing').length;
    const expected = 10 / E.stats(s.heroes[0]).every;
    assert.ok(strikes >= expected - 2 && strikes <= expected + 2, `${strikes} strikes, expected about ${expected}`);
  });

  it('monsters fight back and can kill a hero, which costs exactly one life', () => {
    const s = match();
    visit(s, 5);
    const events = run(s, 60, (m) => m.lives[0] < 20);
    assert.ok(events.some((e) => e.type === 'death' && e.side === 0), 'the boss must defeat a fresh hero');
    assert.strictEqual(s.lives[0], 20 - E.RULES.deathLoss);
    assert.strictEqual(s.lives[1], 20);
    run(s, 12);
    assert.strictEqual(s.heroes[0].dead, false, 'the hero returns after a while');
  });

  it('hunting pays gold and experience and leads to a higher level', () => {
    const s = match();
    E.learn(s, 0, 'q');
    visit(s, 1);
    const gold = s.heroes[0].gold;
    run(s, 25);
    assert.ok(s.heroes[0].gold > gold);
    assert.ok(s.heroes[0].tally.monsters >= 3);
    E.earn(s, s.heroes[0], 0, 200, s.heroes[0]);
    assert.ok(s.heroes[0].level >= 2);
    assert.ok(s.heroes[0].points >= 1);
  });
});

describe('Celestial Colosseum: duels', () => {
  function duel(options) {
    const s = match(options);
    s.duelIn = 0.01;
    run(s, 5, (m) => m.phase === 'duel');
    assert.strictEqual(s.phase, 'duel');
    return s;
  }

  it('the loser loses five lives, whichever side it is', () => {
    for (const loser of [0, 1]) {
      const s = duel();
      E.hurt(s, s.heroes[1 - loser], s.heroes[loser], 1e6, 'pure');
      run(s, 0.1);
      assert.strictEqual(s.lives[loser], 20 - E.RULES.duelLoss);
      assert.strictEqual(s.lives[1 - loser], 20);
      assert.strictEqual(s.heroes[loser].tally.deaths, 0, 'a duel is not counted as a death on top');
      run(s, 5, (m) => m.phase === 'hunt');
      assert.ok(!s.heroes[loser].dead);
    }
  });

  it('always ends with a result: when time runs out, the healthier hero wins', () => {
    const s = duel();
    s.heroes[0].x = E.CENTER.x - 60; s.heroes[1].x = E.CENTER.x + 60;
    s.duelTime = E.RULES.duelMax - 0.02;
    s.heroes[0].hp *= 0.5;
    const end = run(s, 1).find((e) => e.type === 'duelClose');
    assert.strictEqual(end.winner, 1);
    assert.strictEqual(end.byTime, true);
    assert.strictEqual(s.lives[0], 15);
  });

  it('the match ends when a side has no lives left', () => {
    const s = duel({ lives: 5 });
    E.hurt(s, s.heroes[0], s.heroes[1], 1e6, 'pure');
    run(s, 10);
    assert.strictEqual(s.phase, 'over');
    assert.strictEqual(s.winner, 0);
  });
});

describe('Celestial Colosseum: shop and items', () => {
  it('sells only in the own sanctuary and only for enough gold', () => {
    const s = match();
    const h = s.heroes[0];
    h.gold = 10;
    assert.strictEqual(E.buy(s, 0, 'ring'), 'gold');
    h.gold = 1000;
    h.x = 900;
    assert.strictEqual(E.buy(s, 0, 'ring'), 'place');
    h.x = E.HOMES[0].x;
    assert.strictEqual(E.buy(s, 0, 'ring'), 'ok');
    assert.strictEqual(h.gold, 1000 - E.ITEMS.ring.cost);
  });

  it('combining uses up parts and charges only what is missing', () => {
    const s = match();
    const h = s.heroes[0];
    h.gold = 2000;
    E.buy(s, 0, 'blade');
    const q = E.quote(h, 'twinsun');
    assert.strictEqual(q.cost, E.ITEMS.twinsun.fee + E.ITEMS.clasp.cost);
    assert.strictEqual(E.buy(s, 0, 'twinsun'), 'ok');
    assert.deepStrictEqual(h.items, ['twinsun']);
  });

  it('the strongest items need a star core, which only the boss drops', () => {
    const s = match();
    const h = s.heroes[0];
    h.gold = 5000;
    assert.strictEqual(E.buy(s, 0, 'grove'), 'core');
    assert.strictEqual(E.buy(s, 0, 'core'), 'unknown');
    const boss = s.monsters.find((m) => m.type === 'boss');
    h.x = boss.x; h.y = boss.y + 40; h.hp = 1e6;
    E.hurt(s, h, boss, 1e6, 'pure');
    assert.strictEqual(s.drops.length, 1);
    run(s, 2);
    assert.deepStrictEqual(h.items, ['core']);
    h.x = E.HOMES[0].x; h.y = E.HOMES[0].y;
    assert.strictEqual(E.buy(s, 0, 'grove'), 'ok');
    assert.deepStrictEqual(h.items, ['grove']);
  });

  it('every tome does what it says', () => {
    const s = match();
    const h = s.heroes[0];
    h.gold = 5000;
    const before = E.stats(h);
    E.buyTome(s, 0, 'agi');
    assert.ok(E.stats(h).every < before.every, 'agility must speed up attacks');
    E.buyTome(s, 0, 'str');
    assert.ok(E.stats(h).maxHp > before.maxHp);
    E.buyTome(s, 0, 'int');
    assert.ok(E.stats(h).power > before.power && E.stats(h).cdr > before.cdr);
  });
});

describe('Celestial Colosseum: events', () => {
  it('no event in the first hunt, exactly one kind at a time afterwards', () => {
    const s = match();
    s.duelIn = 60;
    assert.ok(!run(s, 59).some((e) => e.type === 'happening'));
    run(s, 80, (m) => m.duelNo === 1 && m.phase === 'hunt');
    s.duelIn = 90;
    assert.strictEqual(run(s, 60).filter((e) => e.type === 'happening').length, 1);
  });

  it('gold rain falls in mirrored pairs and pays whoever walks over a coin', () => {
    const s = match();
    E.startHappening(s, 'rain');
    run(s, 0.2);
    assert.strictEqual(s.coins.length, 2);
    assert.strictEqual(s.coins[0].x + s.coins[1].x, E.WORLD.w);
    const gold = s.heroes[0].gold;
    s.heroes[0].x = s.coins[0].x; s.heroes[0].y = s.coins[0].y;
    const worth = s.coins[0].gold;
    run(s, 0.5);
    assert.strictEqual(s.heroes[0].gold, gold + worth);
  });

  it('the lantern blesses a hero who stands there alone, until after the next duel', () => {
    const s = match();
    const [a, b] = s.heroes;
    E.startHappening(s, 'race');
    a.x = b.x = s.happening.x; a.y = s.happening.y; b.y = s.happening.y + 40;
    a.hp = b.hp = 1e6;
    run(s, 4);
    assert.ok(!a.bless && !b.bless, 'nobody wins while both are there');
    b.x = E.HOMES[1].x; b.y = E.HOMES[1].y;
    const before = E.stats(a).dmg;
    run(s, 4);
    assert.ok(a.bless);
    assert.ok(E.stats(a).dmg > before);
    s.duelIn = 0.01;
    run(s, 5, (m) => m.phase === 'duel');
    assert.ok(a.bless, 'the blessing counts in the duel');
    E.hurt(s, a, b, 1e7, 'pure');
    run(s, 0.1);
    assert.ok(!a.bless);
  });

  it('double bounty doubles the gold of monsters', () => {
    const pay = (kind) => {
      const s = match();
      if (kind) E.startHappening(s, kind);
      const m = s.monsters.find((u) => u.type === 'ram');
      const gold = s.heroes[0].gold;
      E.hurt(s, s.heroes[0], m, 1e6, 'pure');
      return s.heroes[0].gold - gold;
    };
    assert.strictEqual(pay('double'), 2 * pay(null));
  });
});

describe('Celestial Colosseum: heroes and rival', () => {
  it('offers three heroes with three working abilities each', () => {
    const ids = Object.keys(E.HEROES);
    assert.strictEqual(ids.length, 3);
    for (const hero of ids) for (const key of ['q', 'e', 'r']) {
      const s = match({ hero });
      const h = s.heroes[0];
      h.level = 5; h.points = 3;
      visit(s, 3, 90);
      h.hp = 1e5;
      assert.strictEqual(E.cast(s, 0, key), 'learn');
      assert.ok(E.learn(s, 0, key));
      assert.strictEqual(E.cast(s, 0, key), 'ok', `${hero} ${key}`);
      assert.ok(h.cds[key] > 0);
      run(s, 0.5);
      assert.strictEqual(E.cast(s, 0, key), 'cooldown');
    }
  });

  it('the rival hunts, levels up and shops without any help', () => {
    const s = match({ rivalAi: true });
    run(s, 150);
    const r = s.heroes[1];
    assert.ok(r.level >= 3, `level ${r.level}`);
    assert.ok(r.items.length >= 1);
    assert.ok(r.tally.monsters >= 8);
  });

  it('on "normal" both sides collect the same, "easy" and "hard" differ as announced', () => {
    assert.strictEqual(E.LEVELS.normal.gain, 1);
    assert.strictEqual(E.LEVELS.easy.gain, 0.7);
    assert.strictEqual(E.LEVELS.hard.gain, 1.15);
    assert.ok(html.includes('30 % weniger') && html.includes('15 % mehr'));
  });

  it('whole matches between two computer heroes always finish with a winner', () => {
    const ids = Object.keys(E.HEROES);
    ids.forEach((hero, i) => {
      const s = E.createMatch({ hero, rival: ids[(i + 1) % 3], autoPlayer: 'normal', seed: 40 + i });
      run(s, 40 * 60);
      assert.strictEqual(s.phase, 'over', `${hero} did not finish`);
      assert.strictEqual(s.lives[1 - s.winner], 0);
      assert.ok(s.lives[s.winner] > 0);
    });
  });

  it('an open match can be stored as JSON and continued', () => {
    const s = match({ rivalAi: true });
    run(s, 30);
    const copy = JSON.parse(JSON.stringify(s));
    run(s, 20);
    run(copy, 20);
    assert.strictEqual(copy.heroes[1].gold, s.heroes[1].gold);
    assert.strictEqual(copy.time, s.time);
  });
});

describe('Celestial Colosseum: page', () => {
  it('has German and English texts for the same keys', () => {
    const source = html.match(/var TEXT = ({[\s\S]*?\n {6}});/);
    const texts = new Function(`return ${source[1]}`)();
    assert.deepStrictEqual(Object.keys(texts.en).sort(), Object.keys(texts.de).sort());
    assert.strictEqual(texts.en.how.length, texts.de.how.length);
  });

  it('works without browser dialogs and without foreign servers', () => {
    assert.doesNotMatch(html, /\b(alert|confirm|prompt)\s*\(/);
    assert.doesNotMatch(html, /(src|href)=["']https?:/);
    assert.doesNotMatch(html, /@import|url\(\s*["']?https?:/);
  });
});
