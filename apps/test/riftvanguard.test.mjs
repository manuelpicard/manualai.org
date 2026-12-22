import { describe, it } from 'node:test';
import assert from 'node:assert';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

// Plays Rift Vanguard without a browser: the rules live in their own script
// block (#rift-engine) that knows neither the DOM nor the network.
const html = fs.readFileSync(path.join(process.cwd(), 'apps', 'riftvanguard', 'index.html'), 'utf8');
const block = (id) => {
  const m = html.match(new RegExp(`<script id="${id}">([\\s\\S]*?)</script>`));
  assert.ok(m, `script block #${id} must exist`);
  return m[1];
};

function loadEngine() {
  const ctx = vm.createContext({});
  vm.runInContext(block('rift-engine'), ctx);
  return ctx.RiftEngine;
}
const E = loadEngine();
const DEF = E.MONSTER;

// A match without computer and without the free waves, for single rules.
function quiet(opts = {}) {
  const m = E.createMatch({ level: null, seed: 7, ...opts });
  m.waveIn = 1e9;
  return m;
}
function run(m, seconds) {
  const end = m.t + seconds;
  while (m.t < end && !m.over) E.step(m);
  return m;
}
const put = (m, side, id, x, y, extra = {}) =>
  E.spawn(m, m.sides[side], { def: DEF[id], x, y, scale: 1, bounty: 5, ...extra });
const parkHero = (m, side) => { const h = m.sides[side].hero; h.dead = 1e6; h.deadTotal = 1e6; };

describe('Rift Vanguard: rules', () => {
  it('sending costs gold and stock, raises income and reaches the other lane', () => {
    const m = quiet();
    const [me, foe] = m.sides;
    const gold = me.gold, income = me.income;
    assert.strictEqual(E.send(m, 0, 'moosling'), 'ok');
    assert.strictEqual(me.gold, gold - DEF.moosling.cost);
    assert.strictEqual(me.income, income + DEF.moosling.inc);
    assert.strictEqual(me.stock.moosling.n, DEF.moosling.stock - 1);
    run(m, 3);
    assert.strictEqual(foe.lane.length, DEF.moosling.count, 'monsters walk on the rival lane');
    assert.strictEqual(me.lane.length, 0, 'own lane stays empty');
  });

  it('refuses purchases without gold, without stock or above the unlocked tier', () => {
    const m = quiet();
    m.sides[0].gold = 0;
    assert.strictEqual(E.send(m, 0, 'moosling'), 'gold');
    m.sides[0].gold = 1e6;
    assert.strictEqual(E.send(m, 0, 'misthare'), 'locked');
    for (let i = 0; i < DEF.moosling.stock; i++) assert.strictEqual(E.send(m, 0, 'moosling'), 'ok');
    assert.strictEqual(E.send(m, 0, 'moosling'), 'stock');
    run(m, DEF.moosling.refill + 0.2);
    assert.strictEqual(m.sides[0].stock.moosling.n, 1, 'stock refills over time');
  });

  it('pays the income every 10 seconds', () => {
    const m = quiet();
    m.sides[0].gold = 0;
    run(m, 9.5);
    assert.strictEqual(m.sides[0].gold, 0);
    run(m, 1);
    assert.strictEqual(m.sides[0].gold, m.sides[0].income);
  });

  it('unlocks four tiers in order', () => {
    const m = quiet();
    assert.strictEqual(E.tierUp(m, 0), 'gold');
    m.sides[0].gold = 1e6;
    for (const tier of [2, 3, 4]) {
      assert.strictEqual(E.tierUp(m, 0), 'ok');
      assert.strictEqual(m.sides[0].tier, tier);
    }
    assert.strictEqual(E.tierUp(m, 0), 'max');
    for (let t = 1; t <= 4; t++) assert.strictEqual(E.MONSTERS.filter((x) => x.tier === t).length, 3);
  });

  it('a monster that gets through costs one life, the colossus five', () => {
    const m = quiet();
    parkHero(m, 0);
    put(m, 0, 'moosling', 50, E.LANE.gate - 2);
    run(m, 1);
    assert.strictEqual(m.sides[0].lives, E.RULES.lives - 1);
    put(m, 0, 'colossus', 50, E.LANE.gate - 2);
    run(m, 1);
    assert.strictEqual(m.sides[0].lives, E.RULES.lives - 6);
  });

  it('ends the match once a side has no lives and stays ended', () => {
    for (const loser of [0, 1]) {
      const m = quiet();
      parkHero(m, loser);
      m.sides[loser].lives = 1;
      put(m, loser, 'moosling', 50, E.LANE.gate - 1);
      run(m, 2);
      assert.strictEqual(m.over, true);
      assert.strictEqual(m.winner, 1 - loser);
      assert.strictEqual(m.sides[loser].lives, 0);
      const t = m.t;
      E.step(m);
      assert.strictEqual(m.t, t, 'nothing moves after the end');
      m.sides[0].gold = 1e6;
      assert.notStrictEqual(E.send(m, 0, 'moosling'), 'ok');
    }
  });
});

describe('Rift Vanguard: hero and monsters', () => {
  it('attacks have a range and a pause', () => {
    const m = quiet({ hero: 'borka' });
    const h = m.sides[0].hero;
    const far = put(m, 0, 'slagbreaker', 95, 20);
    h.x = 5; h.y = 140; E.moveTo(m, 0, 5, 140);
    run(m, 0.5);
    assert.strictEqual(far.hp, far.maxHp, 'out of range means no damage');
    far.x = far.home = h.x + 8; far.y = h.y - 4; far.root = 99;
    run(m, 5);
    const hits = m.events.filter((e) => e.type === 'attack' && e.side === 0).length;
    assert.ok(hits >= 4 && hits <= 6, `about one attack per second, got ${hits} in 5 s`);
    assert.ok(far.hp < far.maxHp);
  });

  it('monsters hurt the hero, a fallen hero comes back', () => {
    const m = quiet({ hero: 'ilva' });
    const h = m.sides[0].hero;
    const wolf = put(m, 0, 'ashwolf', h.x + 4, h.y);
    wolf.hp = wolf.maxHp = 1e9;
    run(m, 1.5);
    assert.ok(h.hp < h.maxHp, 'the hero loses health');
    run(m, 25);
    assert.ok(m.sides[0].stats.deaths >= 1, 'the hero falls');
    m.sides[0].lane.length = 0;
    run(m, 20);
    assert.strictEqual(h.dead, 0);
    assert.ok(h.hp > 0);
  });

  it('a hero holds only a limited number of monsters, runners never stop', () => {
    for (const hero of ['borka', 'ilva', 'renko']) {
      const m = quiet({ hero });
      const h = m.sides[0].hero;
      for (let i = 0; i < 14; i++) { const c = put(m, 0, 'ashwolf', h.x - 14 + i * 2, h.y - 8); c.hp = c.maxHp = 1e9; c.dmg = 0; }
      const hare = put(m, 0, 'misthare', h.x, h.y - 6); hare.hp = hare.maxHp = 1e9;
      E.step(m);
      const bound = m.sides[0].lane.filter((c) => c.bound).length;
      assert.strictEqual(bound, E.HEROES[hero].hold, `${hero} holds ${E.HEROES[hero].hold}`);
      assert.strictEqual(hare.bound, false);
    }
  });

  it('armor blunts attacks, mirror beetles resist spells', () => {
    const m = quiet({ hero: 'renko' });
    const h = m.sides[0].hero;
    h.power = 100; h.mana = 1e6;
    const beetle = put(m, 0, 'mirrorbeetle', h.x + 10, h.y), wolf = put(m, 0, 'ashwolf', h.x + 20, h.y);
    wolf.hp = wolf.maxHp = beetle.hp = beetle.maxHp = 1e6;
    E.setDir(m, 0, 1, 0);
    assert.strictEqual(E.cast(m, 0, 0), 'ok');
    const a = 1e6 - beetle.hp, b = 1e6 - wolf.hp;
    assert.ok(a > 0 && b > 0);
    assert.ok(Math.abs(a / b - E.TRAIT.wardSpell) < 1e-6);
  });

  it('frost slows for a while, not forever', () => {
    const m = quiet({ hero: 'ilva' });
    const h = m.sides[0].hero;
    const c = put(m, 0, 'colossus', h.x + 20, h.y - 10);
    c.hp = c.maxHp = 1e9; c.dmg = 0;
    assert.strictEqual(E.cast(m, 0, 1), 'ok');
    let y = c.y; run(m, 1); const slow = c.y - y;
    run(m, 5);
    y = c.y; run(m, 1); const normal = c.y - y;
    assert.ok(slow < normal * 0.6, `slowed ${slow.toFixed(2)} vs. ${normal.toFixed(2)}`);
  });

  it('the seal clears the lane without gold and experience, twice per match', () => {
    const m = quiet();
    const s = m.sides[0];
    for (let i = 0; i < 6; i++) put(m, 0, 'moosling', 20 + i * 8, 60);
    const gold = s.gold, xp = s.hero.xp;
    assert.strictEqual(E.seal(m, 0), 'ok');
    assert.strictEqual(s.lane.length, 0);
    assert.strictEqual(s.gold, gold);
    assert.strictEqual(s.hero.xp, xp);
    put(m, 0, 'moosling', 50, 20);
    assert.strictEqual(E.seal(m, 0), 'cooldown');
    s.sealCd = 0; assert.strictEqual(E.seal(m, 0), 'ok');
    s.sealCd = 0; assert.strictEqual(E.seal(m, 0), 'empty');
  });

  it('every hero has three working spells, the third from level 4', () => {
    for (const hero of Object.keys(E.HEROES)) {
      const m = quiet({ hero });
      const s = m.sides[0], h = s.hero;
      h.mana = h.maxMana = 1e6;
      assert.strictEqual(E.cast(m, 0, 2), 'level');
      h.level = E.ULT_LEVEL;
      for (const slot of [0, 1, 2]) {
        s.lane.length = 0;
        const c = put(m, 0, 'peathulk', h.x + 8, h.y - 6);
        c.hp = c.maxHp = 1e6;
        h.attackCd = 99;
        assert.strictEqual(E.cast(m, 0, slot), 'ok', `${hero} spell ${slot}`);
        assert.strictEqual(E.cast(m, 0, slot), 'cooldown');
        const shield = h.shield;
        run(m, 3.2);
        assert.ok(c.hp < c.maxHp || shield > 0, `${hero} spell ${slot} must have an effect`);
      }
    }
  });

  it('shop items do what they promise', () => {
    const m = quiet();
    const s = m.sides[0], h = s.hero;
    s.gold = 1e7;
    const before = { ...h };
    for (const id of ['blade', 'ring', 'spring', 'boots']) assert.strictEqual(E.buy(m, 0, id), 'ok');
    assert.ok(Math.abs(h.attack / before.attack - 1.28) < 1e-9);
    assert.ok(Math.abs(h.power / before.power - 1.28) < 1e-9);
    assert.ok(Math.abs(h.maxHp / before.maxHp - 1.24) < 0.01 && h.armor > before.armor);
    assert.ok(h.speed > before.speed && h.every < before.every);
    assert.strictEqual(E.buy(m, 0, 'potion'), 'full');
    h.hp = 1;
    assert.strictEqual(E.buy(m, 0, 'potion'), 'ok');
    assert.ok(Math.abs(h.hp - (1 + h.maxHp * 0.6)) < 1);
    for (let i = 0; i < 20; i++) E.buy(m, 0, 'boots');
    assert.strictEqual(s.items.boots, E.ITEMS.boots.max);
  });
});

describe('Rift Vanguard: computer opponent', () => {
  const duel = (hero, a, b, seed) => {
    const m = E.createMatch({ hero, ai0: a, level: b, seed });
    while (!m.over && m.t < 1200) E.step(m);
    return m;
  };

  it('builds income, sends monsters and equips its hero', () => {
    const m = E.createMatch({ hero: 'borka', level: 'normal', seed: 3 });
    m.sides[0].lives = 1e6;
    run(m, 240);
    const foe = m.sides[1];
    assert.ok(foe.income > E.RULES.startIncome * 5, `income ${foe.income}`);
    assert.ok(foe.stats.sent > 40);
    assert.ok(foe.tier >= 2);
  });

  it('plays by the same rules: every coin of income comes from a purchase', () => {
    const m = E.createMatch({ hero: 'renko', ai0: 'normal', level: 'hard', seed: 5 });
    const bought = [0, 0];
    while (!m.over && m.t < 420) {
      E.step(m);
      m.events.splice(0).forEach((e) => { if (e.type === 'send') bought[e.side] += DEF[e.id].inc; });
    }
    m.sides.forEach((s, i) => assert.strictEqual(s.income, E.RULES.startIncome + bought[i]));
  });

  it('beats a player who does nothing', () => {
    const m = E.createMatch({ hero: 'ilva', level: 'easy', seed: 11 });
    while (!m.over && m.t < 1200) E.step(m);
    assert.strictEqual(m.winner, 1);
  });

  it('gets stronger with each level, and every match ends', () => {
    let normal = 0, hard = 0;
    for (const [i, hero] of ['borka', 'ilva', 'renko'].entries()) {
      const a = duel(hero, 'normal', 'easy', 20 + i), b = duel(hero, 'hard', 'normal', 40 + i);
      assert.ok(a.over && b.over, 'matches end within 20 minutes');
      if (a.winner === 0) normal++;
      if (b.winner === 0) hard++;
    }
    assert.strictEqual(normal, 3, 'normal beats easy');
    assert.ok(hard >= 2, 'hard beats normal at least twice in three');
  });

  it('is reproducible with the same seed', () => {
    const a = duel('borka', 'normal', 'easy', 99), b = duel('borka', 'normal', 'easy', 99);
    assert.strictEqual(a.t, b.t);
    assert.strictEqual(JSON.stringify(a.sides[0].stats), JSON.stringify(b.sides[0].stats));
  });
});

describe('Rift Vanguard: rivals, short matches, resuming', () => {
  const state = (m) => m.sides.map((s) => [s.lives, Math.round(s.gold), s.income, s.tier, s.hero.level, Math.round(s.hero.hp), s.lane.length, s.stats.sent, s.stats.kills]);
  const duel = (opts) => E.createMatch({ hero: 'borka', rivalHero: 'renko', level: 1, ai0: 'normal', length: 'short', seed: 11, ...opts });

  it('a saved match continues exactly like one that was never interrupted', () => {
    for (const at of [40, 95, 170]) {
      const a = run(duel(), at);
      const text = E.save(a);
      const b = E.load(text);
      assert.ok(b, 'saved match loads');
      assert.strictEqual(E.save(b), text, 'nothing gets lost');
      run(a, 60); run(b, 60);
      assert.strictEqual(b.t, a.t);
      assert.deepStrictEqual(state(b), state(a), `continued from second ${at}`);
    }
  });

  it('refuses broken, foreign and finished saves', () => {
    const m = run(duel(), 30), text = E.save(m);
    for (const bad of [null, '', '{', '{}', '[]', '"x"', text.slice(0, -5), text.replace('"v":1', '"v":99')]) assert.strictEqual(E.load(bad), null);
    m.sides[1].lives = 0; run(m, 1);
    assert.ok(m.over);
    assert.strictEqual(E.load(E.save(m)), null);
  });

  it('a short match has its own rules, the same for both sides, and ends sooner', () => {
    const short = quiet({ length: 'short' }), long = quiet({ length: 'long' });
    for (const s of short.sides) {
      assert.strictEqual(s.lives, E.LENGTHS.short.lives);
      assert.strictEqual(s.gold, E.LENGTHS.short.startGold);
      assert.strictEqual(s.income, E.LENGTHS.short.startIncome);
    }
    assert.strictEqual(long.sides[0].lives, E.RULES.lives);
    const mean = (length) => [1, 2, 3].reduce((sum, seed) => sum + run(E.createMatch({ hero: 'borka', level: 'normal', ai0: 'normal', length, seed }), 3000).t, 0) / 3;
    const s = mean('short'), l = mean('long');
    assert.ok(s < l * 0.75, `short ${Math.round(s)} s, long ${Math.round(l)} s`);
    assert.ok(s > 120 && s < 480, `short match takes ${Math.round(s)} s`);
  });

  it('a rival has a style, not other rules', () => {
    for (const rival of Object.keys(E.RIVALS)) {
      const m = E.createMatch({ hero: 'borka', rival, rivalHero: 'borka', level: 1, length: 'short', seed: 3 });
      const strip = (s) => { const { ai, id, ...rest } = s; return JSON.parse(JSON.stringify(rest, (k, v) => (['x', 'post', 'goal'].includes(k) ? 0 : v))); };
      assert.deepStrictEqual(strip(m.sides[1]), strip(m.sides[0]), `${rival} starts with the same`);
    }
  });

  it('the climb has ten rungs: the first is easy, the last one is not', () => {
    assert.strictEqual(E.LADDER.length, 10);
    const wins = (rung) => [1, 2, 3, 4].filter((seed) => run(E.createMatch({ hero: 'borka', rivalHero: E.RIVALS[rung.rival].hero, rival: rung.rival, level: rung.level, ai0: 1, length: 'short', seed }), 1500).winner === 0).length;
    for (const g of E.LADDER) assert.ok(E.RIVALS[g.rival] && g.level >= 0 && g.level <= 2);
    assert.strictEqual(wins(E.LADDER[0]), 4);
    assert.ok(wins(E.LADDER[9]) <= 1);
  });
});

describe('Rift Vanguard: page', () => {
  const ui = block('rift-ui');
  const dict = ui.match(/const I18N = (\{[\s\S]*?\n {6}\});/);
  assert.ok(dict, 'I18N dictionary must exist');
  const I18N = vm.runInNewContext(`(${dict[1]})`);

  it('has every text in German and English', () => {
    const shape = (o, p = '') => Object.keys(o).flatMap((k) => {
      const v = o[k];
      return v && typeof v === 'object' ? shape(v, `${p}${k}.`) : [`${p}${k}`];
    });
    assert.deepStrictEqual(shape(I18N.de), shape(I18N.en));
    for (const t of [I18N.de, I18N.en]) {
      for (const m of E.MONSTERS) assert.strictEqual(t.monsters[m.id].length, 3, m.id);
      for (const h of Object.keys(E.HEROES)) assert.strictEqual(t.heroes[h].s.length, 3, h);
      for (const i of Object.keys(E.ITEMS)) assert.ok(t.items[i], i);
      for (const r of Object.keys(E.RIVALS)) assert.ok(t.rivals[r][0] && t.rivals[r][1], r);
    }
    for (const [, key] of html.matchAll(/data-i18n(?:-aria)?="(\w+)"/g)) assert.ok(I18N.de[key], `text ${key}`);
  });

  it('the numbers in the texts match the rules', () => {
    for (const t of [I18N.de, I18N.en]) {
      assert.match(t.heroes.borka.d, new RegExp(`\\b${E.HEROES.borka.hold}\\b`));
      assert.match(t.heroes.ilva.d, new RegExp(`\\b${E.HEROES.ilva.hold}\\b`));
      assert.match(t.heroes.renko.d, new RegExp(`\\b${E.HEROES.renko.hold}\\b`));
      assert.match(t.monsters.colossus[1], new RegExp(`\\b${DEF.colossus.lives}\\b`));
      assert.match(t.no.level, new RegExp(`\\b${E.ULT_LEVEL}\\b`));
      assert.match(t.rule2, new RegExp(`\\b${E.RULES.payout}\\b`));
      assert.match(t.rule2, new RegExp(`\\b${E.LENGTHS.short.payout}\\b`));
      for (const m of E.MONSTERS) {
        const n = t.monsters[m.id][1].match(/^(\d)/);
        if (n) assert.strictEqual(Number(n[1]), m.count, m.id);
      }
    }
  });

  it('draws every figure itself and loads nothing from elsewhere', () => {
    const art = block('rift-art');
    for (const id of [...E.MONSTERS.map((m) => m.id), ...Object.keys(E.HEROES), 'riftling', 'shard']) {
      assert.match(art, new RegExp(`\\b${id}: function`), `figure ${id}`);
    }
    assert.doesNotMatch(html, /<script[^>]+src=|<link[^>]+stylesheet|@import|url\(|https?:\/\//);
    assert.doesNotMatch(html, /\b(alert|confirm|prompt)\(/);
  });

  it('scripts are valid JavaScript', () => {
    for (const id of ['rift-engine', 'rift-art', 'rift-ui']) assert.doesNotThrow(() => new vm.Script(block(id)));
  });
});
