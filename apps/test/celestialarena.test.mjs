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
  it('offers six heroes with three working abilities each', () => {
    const ids = Object.keys(E.HEROES);
    assert.strictEqual(ids.length, 6);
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

  const ready = (hero, tier = 3, gap = 90) => {
    const s = match({ hero });
    const h = s.heroes[0];
    h.level = 8; h.points = 8;
    ['q', 'e', 'r'].forEach((k) => E.learn(s, 0, k));
    const camp = visit(s, tier, gap);
    h.hp = 1e6;
    return { s, h, foes: s.monsters.filter((m) => m.camp === camp.index) };
  };

  it('Brana leaps to her target, stuns it, and takes less damage with Ore Skin', () => {
    const { s, h, foes } = ready('brana', 3, 200);
    E.orderAttack(s, 0, foes[0].uid);
    const gap = E.dist(h, foes[0]);
    E.cast(s, 0, 'q');
    run(s, 0.34);
    assert.ok(E.dist(h, foes[0]) < gap - 60);
    assert.ok(foes[0].stunT > 0 && foes[0].hp < foes[0].maxHp);
    const plain = E.hurt(s, null, h, 100, 'magic');
    E.cast(s, 0, 'r');
    assert.ok(E.hurt(s, null, h, 100, 'magic') < plain * 0.75);
  });

  it('Kesh appears behind the target and some attacks miss in the mist', () => {
    const { s, h, foes } = ready('kesh', 3, 200);
    E.orderAttack(s, 0, foes[0].uid);
    const from = h.x;
    E.cast(s, 0, 'q');
    assert.ok(from < foes[0].x && h.x > foes[0].x);
    E.cast(s, 0, 'e');
    let missed = 0;
    for (let i = 0; i < 400; i++) if (E.hurt(s, foes[0], h, 10, 'blow') === 0) missed++;
    assert.ok(missed > 200 && missed < 280, `${missed} of 400 missed`);
  });

  it('the swarm of Mirra follows its victim, and her balm heals', () => {
    const { s, h, foes } = ready('mirra', 5, 200);
    E.orderAttack(s, 0, foes[0].uid);
    E.cast(s, 0, 'q');
    const start = foes[0].hp;
    run(s, 1);
    const zone = s.zones.find((z) => z.look === 'swarm');
    assert.ok(Math.hypot(zone.x - foes[0].x, zone.y - foes[0].y) < 6);
    assert.ok(foes[0].hp < start);
    const calm = match({ hero: 'mirra' });
    calm.heroes[0].x = 380; calm.heroes[0].y = 620; calm.heroes[0].hp = 100;
    E.learn(calm, 0, 'e'); E.cast(calm, 0, 'e'); run(calm, 3);
    assert.ok(calm.heroes[0].hp > 150);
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
      const s = E.createMatch({ hero, rival: ids[(i + 1) % ids.length], autoPlayer: 'normal', seed: 40 + i });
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

describe('Celestial Colosseum: tournament', () => {
  it('has ten rounds with known heroes and rules, and the rival grows stronger', () => {
    assert.strictEqual(E.LADDER.length, 10);
    E.LADDER.forEach((r, i) => {
      assert.ok(E.HEROES[r.rival] && E.LEVELS[r.level]);
      assert.ok(!r.twist || E.TWISTS[r.twist]);
      if (i) assert.ok(r.gain >= E.LADDER[i - 1].gain, `round ${i + 1}`);
      const s = E.createMatch({ hero: 'ilvar', rival: r.rival, difficulty: r.level, gain: r.gain, twist: r.twist, lives: r.lives });
      assert.strictEqual(s.ai[1].gain, r.gain, 'the announced share must be the real one');
      assert.strictEqual(s.ai[0], null);
    });
  });

  it('special rules do what they announce, for both sides', () => {
    const plain = match(), at = (twist) => match({ twist });
    const ram = (s) => s.monsters.find((m) => m.type === 'ram');
    assert.strictEqual(ram(at('gold')).gold, Math.round(ram(plain).gold * 1.5));
    assert.ok(ram(at('giants')).maxHp > ram(plain).maxHp && ram(at('giants')).r > ram(plain).r);
    assert.strictEqual(at('rush').duelIn, 60);
    for (const side of [0, 1]) {
      const usual = E.stats(plain.heroes[side]);
      assert.ok(Math.abs(E.stats(at('glass').heroes[side]).dmg / usual.dmg - 1.35) < 0.001);
      assert.ok(E.stats(at('swift').heroes[side]).cdr > usual.cdr + 0.25);
      assert.deepStrictEqual(at('core').heroes[side].items, ['core']);
    }
    const tight = at('ring');
    tight.duelIn = 0.01;
    run(tight, 5, (m) => m.phase === 'duel');
    tight.heroes.forEach((h) => { h.hp = 1e6; });
    run(tight, 10);
    assert.ok(tight.ring < E.RULES.pitRadius);
  });

  it('gives one to three stars by the lives that are left', () => {
    const stars = (winner, left) => E.starsFor({ winner, lives: [left, 0], startLives: 10 });
    assert.deepStrictEqual([stars(1, 9), stars(0, 1), stars(0, 5), stars(0, 8)], [0, 1, 2, 3]);
  });

  it('continues matches stored by the previous version', () => {
    const s = JSON.parse(JSON.stringify(match({ rivalAi: true })));
    delete s.twist;
    s.heroes.forEach((h) => ['fireT', 'fireTick', 'fireDmg', 'mistT', 'whirlT', 'whirlTick', 'balmT', 'balm', 'beeTick', 'twist'].forEach((k) => delete h[k]));
    E.adopt(s);
    run(s, 20);
    s.heroes.forEach((h) => assert.ok(Number.isFinite(h.hp) && Number.isFinite(h.x)));
  });
});

describe('Celestial Colosseum: page', () => {
  it('has German and English texts for the same keys', () => {
    const source = html.match(/var TEXT = ({[\s\S]*?\n {6}});/);
    const texts = new Function(`return ${source[1]}`)();
    assert.deepStrictEqual(Object.keys(texts.en).sort(), Object.keys(texts.de).sort());
    assert.strictEqual(texts.en.how.length, texts.de.how.length);
    const names = new Function(`return ${html.match(/var NAMES = ({[\s\S]*?\n {6}});/)[1]}`)();
    for (const lang of ['de', 'en']) {
      for (const id of Object.keys(E.HEROES)) assert.ok(names[lang][id] && names[lang].skills[id].r, `${lang} ${id}`);
      for (const id of Object.keys(E.TWISTS)) assert.ok(texts[lang][`tw_${id}`] && texts[lang][`tw_${id}Sub`], `${lang} ${id}`);
    }
  });

  it('works without browser dialogs and without foreign servers', () => {
    assert.doesNotMatch(html, /\b(alert|confirm|prompt)\s*\(/);
    assert.doesNotMatch(html, /(src|href)=["']https?:/);
    assert.doesNotMatch(html, /@import|url\(\s*["']?https?:/);
  });
});
