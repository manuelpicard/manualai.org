import { describe, it } from 'node:test';
import assert from 'node:assert';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const html = fs.readFileSync(path.join(process.cwd(), 'apps', 'malltd', 'index.html'), 'utf8');
const scriptById = (id) => html.match(new RegExp(`<script id="${id}">([\\s\\S]*?)</script>`))[1];

// The page keeps rules and words apart from the DOM, so both run here unchanged.
const sandbox = {};
vm.runInNewContext(`${scriptById('mall-engine')}\n${scriptById('mall-text')}\nthis.E = MallEngine; this.T = MallText;`, sandbox);
const { E, T } = sandbox;
const plain = (value) => JSON.parse(JSON.stringify(value));

const rich = (cash = 1e5) => Object.assign(E.create('normal'), { cash });
const put = (state, type, c, r) => {
  const shop = E.build(state, type, c, r);
  assert.ok(shop, `${type} at ${c},${r}: ${E.buildProblem(state, type, c, r)}`);
  return shop;
};
const run = (state, seconds, each) => {
  for (let i = 0; i < seconds * 30 && state.phase === 'round'; i++) { E.step(state, 1 / 30); if (each) each(state); }
};
// Puts one visitor on the board without anybody else around.
const only = (state, index, type) => {
  state.index = index;
  E.startRound(state);
  state.queue = [{ at: 0, type }];
  E.step(state, 1 / 30);
  return state.walkers[0];
};

// Walls in every second column with a gap at alternating ends.
const FIXED = new Set([...E.FOUNTAIN, ...E.PLANTERS].map(String));
const MAZE = [8, 10, 6, 12, 4, 14, 2].flatMap((c) => {
  const gap = (c / 2) % 2 ? E.ROWS - 1 : 0;
  return [...Array(E.ROWS).keys()].filter((r) => r !== gap && !FIXED.has(String([c, r]))).map((r) => [c, r]);
});

describe('MegaMall Rush: maze', () => {
  it('starts with an open way from the entrance to the office', () => {
    const way = E.path(E.create('normal'));
    assert.deepStrictEqual(plain(way[0]), plain(E.START));
    assert.deepStrictEqual(plain(way.at(-1)), plain(E.END));
  });

  it('gets longer with walls but can never be closed', () => {
    const state = rich();
    const before = E.path(state).length;
    for (const [c, r] of MAZE) put(state, 'sign', c, r);
    assert.ok(E.path(state).length > before * 3, `way of ${E.path(state).length} tiles`);
    assert.strictEqual(E.buildProblem(state, 'sign', 8, 0), 'blocks');
    assert.strictEqual(E.build(state, 'sign', 8, 0), null);
  });

  it('names the reason when a tile cannot be used', () => {
    const state = rich();
    put(state, 'espresso', 3, 3);
    assert.strictEqual(E.buildProblem(state, 'espresso', 3, 3), 'taken');
    assert.strictEqual(E.buildProblem(state, 'espresso', 8, 5), 'taken');
    assert.strictEqual(E.buildProblem(state, 'espresso', 0, 5), 'door');
    state.cash = 10;
    assert.strictEqual(E.buildProblem(state, 'espresso', 4, 3), 'cash');
  });

  it('sends walkers around a wall that is built in front of them', () => {
    const state = rich();
    const foe = only(state, 0, 'trainee');
    run(state, 2);
    for (const r of [5, 4, 6, 3, 7, 2, 8, 1, 9]) put(state, 'sign', 6, r);
    let last = [foe.x, foe.y];
    run(state, 60, () => {
      assert.ok(Math.hypot(foe.x - last[0], foe.y - last[1]) < 0.1, 'no jumps');
      assert.ok(!E.shopAt(state, foe.c, foe.r), 'nobody walks through a wall');
      last = [foe.x, foe.y];
    });
    assert.strictEqual(state.stats.leaked, 1);
  });
});

describe('MegaMall Rush: rounds', () => {
  it('a round stays active until everybody has entered and left', () => {
    const state = E.create('normal');
    E.startRound(state);
    run(state, 0.5);
    assert.strictEqual(state.phase, 'round');
    run(state, 8);
    assert.strictEqual(state.phase, 'round');
    run(state, 120);
    assert.strictEqual(state.phase, 'break');
    assert.strictEqual(state.index, 1);
    assert.strictEqual(state.licence, E.LICENCE - 10); // ten trainees walked in
  });

  it('ends in a loss when the licence is used up, and then stands still', () => {
    const state = E.create('normal');
    while (state.phase === 'break') { E.startRound(state); run(state, 200); }
    assert.strictEqual(state.phase, 'lost');
    assert.strictEqual(state.licence, 0);
    assert.strictEqual(E.startRound(state), false);
    assert.strictEqual(E.buildProblem(state, 'sign', 3, 3), 'closed');
  });

  it('ends in a win after round 20', () => {
    const state = rich();
    state.index = E.PLAN.length - 1;
    E.startRound(state);
    state.queue = [];
    E.step(state, 1 / 30);
    assert.strictEqual(state.phase, 'won');
    assert.strictEqual(state.events.at(-1).medal, 'gold');
  });

  it('has 20 rounds and three bonus rounds whose guests do no harm', () => {
    assert.deepStrictEqual(plain(E.PLAN.filter((p) => p.n).map((p) => p.n)), Array.from({ length: 20 }, (_, i) => i + 1));
    const bonus = E.PLAN.map((p, i) => [p.bonus, i]).filter(([b]) => b);
    assert.strictEqual(bonus.length, 3);
    for (const [, index] of bonus) {
      const state = E.create('normal');
      state.index = index;
      E.startRound(state);
      run(state, 200);
      assert.strictEqual(state.phase, 'break');
      assert.strictEqual(state.licence, E.LICENCE);
    }
  });
});

describe('MegaMall Rush: shops do what their texts say', () => {
  it('bargain bins slow everyone in range, except urgent motions', () => {
    for (const [type, slowed] of [['trainee', true], ['urgent', false]]) {
      const state = rich();
      put(state, 'sale', 3, 4);
      E.startRound(state);
      state.queue = [0, 0.3, 0.6].map((at) => ({ at, type }));
      run(state, 0.7);
      const foes = [...state.walkers];
      for (const f of foes) f.hp = f.maxHp = 1e6;
      let together = 0;
      run(state, 6, () => { together = Math.max(together, foes.filter((f) => f.slow > 0).length); });
      assert.strictEqual(together, slowed ? 3 : 0, type);
    }
  });

  it('Segway patrols stun visitors, except urgent motions', () => {
    for (const [type, stunned] of [['trainee', true], ['urgent', false]]) {
      const state = rich();
      put(state, 'segway', 3, 4);
      const foe = only(state, 0, type);
      foe.hp = foe.maxHp = 1e6;
      let seen = false;
      run(state, 6, () => { seen = seen || foe.stun > 0; });
      assert.strictEqual(seen, stunned, type);
    }
  });

  it('scent clouds hurt a whole group and ignore paper armour', () => {
    const state = rich();
    put(state, 'perfume', 3, 4);
    state.index = 4;
    E.startRound(state);
    state.queue = [0, 0.2, 0.4].map((at) => ({ at, type: 'symmetry' }));
    run(state, 1);
    const foes = [...state.walkers];
    run(state, 8);
    const lost = foes.map((f) => f.maxHp - f.hp);
    assert.ok(lost.every((l) => l > E.SHOPS.perfume.dmg[0]), `damage ${lost}`);
  });

  it('paper armour weakens every hit', () => {
    const damage = (type) => {
      const state = rich();
      put(state, 'espresso', 3, 4);
      const foe = only(state, 4, type);
      foe.hp = foe.maxHp = 1e6;
      foe.speed = 1;
      run(state, 10);
      return 1e6 - foe.hp;
    };
    assert.ok(damage('symmetry') < damage('trainee') * 0.6);
  });

  it('flyers cross the maze in a straight line and only some shops reach them', () => {
    const hurtBy = (type) => {
      const state = rich();
      for (const [c, r] of MAZE) if (c > 8) put(state, 'sign', c, r);
      put(state, type, 4, 4);
      const foe = only(state, 4, 'drone');
      foe.hp = foe.maxHp = 1e6;
      run(state, 40, () => assert.strictEqual(foe.y, E.START.r));
      return foe.hp < 1e6;
    };
    for (const [type, hits] of [['espresso', true], ['perfume', true], ['balloon', true], ['sale', false], ['segway', false], ['gelato', false]]) {
      assert.strictEqual(hurtBy(type), hits, type);
      assert.strictEqual(E.SHOPS[type].hits === 'both' || E.SHOPS[type].hits === 'air', hits, type);
    }
  });

  it('copy offices split into two, the boss seals shops, the refund cart drops its purse', () => {
    const copy = rich();
    const foe = only(copy, 0, 'copy');
    foe.hp = 0;
    E.step(copy, 1 / 30);
    assert.deepStrictEqual(plain(copy.walkers.map((w) => w.type)), ['carbon', 'carbon']);

    const sealed = rich();
    put(sealed, 'gelato', 4, 4);
    only(sealed, 0, 'boss');
    let seal = false;
    run(sealed, 15, () => { seal = seal || sealed.shops[0].sealed > 0; });
    assert.ok(seal);

    const refund = rich(1000);
    refund.index = E.PLAN.findIndex((p) => p.bonus === 'cart');
    E.startRound(refund);
    E.step(refund, 1 / 30);
    refund.walkers[0].hp = 0.001;
    put(refund, 'espresso', 1, 4);
    run(refund, 60);
    assert.strictEqual(refund.stats.bonus, E.FOES.cart.purse);
  });

  it('every customer buys once per shop, and pays double in the sale round', () => {
    const sales = (index, type) => {
      const state = rich();
      put(state, 'gelato', 3, 4);
      only(state, index, type);
      run(state, 60);
      return state.stats.sales;
    };
    assert.strictEqual(sales(0, 'customer'), E.SHOPS.gelato.sale[0]);
    assert.strictEqual(sales(E.PLAN.findIndex((p) => p.bonus === 'sale'), 'customer'), 2 * E.SHOPS.gelato.sale[0]);
  });

  it('allows only four ice cream parlours', () => {
    const state = rich();
    for (let c = 1; c <= E.SHOPS.gelato.max; c++) put(state, 'gelato', c, 3);
    assert.strictEqual(E.buildProblem(state, 'gelato', 10, 3), 'max');
  });
});

describe('MegaMall Rush: money', () => {
  it('gives back everything bought in the current break and 70 % later', () => {
    const state = rich(1000);
    const shop = put(state, 'espresso', 3, 3);
    E.upgrade(state, shop);
    E.sell(state, shop);
    assert.strictEqual(state.cash, 1000);
    const old = put(state, 'espresso', 3, 3);
    E.startRound(state);
    state.queue = [];
    E.step(state, 1 / 30);
    assert.strictEqual(E.refund(old), Math.floor(E.SHOPS.espresso.price * E.REFUND));
  });

  it('lets a shop replace a sign but nothing else', () => {
    const state = rich(1000);
    put(state, 'sign', 3, 3);
    put(state, 'espresso', 3, 3);
    assert.strictEqual(state.shops.length, 1);
    assert.strictEqual(state.cash, 1000 - E.SHOPS.espresso.price);
  });

  it('pays capped interest after a round and is shut during it', () => {
    const state = rich(5000);
    E.deposit(state, 500);
    assert.strictEqual(state.bank, 500);
    E.startRound(state);
    assert.strictEqual(E.withdraw(state, 500), 0);
    state.queue = [];
    E.step(state, 1 / 30);
    assert.strictEqual(state.bank, 500 + Math.floor(500 * E.INTEREST));
    assert.strictEqual(E.interestFor(1e6), E.INTEREST_CAP);
  });

  it('does not buy shops back in the last round', () => {
    const state = rich();
    const shop = put(state, 'espresso', 3, 3);
    state.index = E.PLAN.length - 1;
    E.startRound(state);
    assert.strictEqual(E.sell(state, shop), 0);
  });

  it('counts profit as cash plus bank minus the starting money', () => {
    const state = E.create('normal');
    assert.strictEqual(E.profit(state), 0);
    put(state, 'espresso', 3, 3);
    assert.strictEqual(E.profit(state), -E.SHOPS.espresso.price);
    assert.deepStrictEqual([E.MEDALS.bronze - 1, E.MEDALS.bronze, E.MEDALS.silver, E.MEDALS.gold].map(E.medal), [null, 'bronze', 'silver', 'gold']);
  });
});

describe('MegaMall Rush: saved game', () => {
  it('comes back the same', () => {
    const state = rich(2000);
    for (const [c, r] of MAZE.slice(0, 20)) put(state, 'sign', c, r);
    E.upgrade(state, put(state, 'segway', 8, 3));
    Object.assign(state, { index: 7, bank: 120, licence: 13 });
    const copy = E.load(JSON.parse(JSON.stringify(E.save(state))));
    assert.deepStrictEqual(plain(E.save(copy)), plain(E.save(state)));
    assert.strictEqual(E.path(copy).length, E.path(state).length);
  });

  it('is refused when it is damaged', () => {
    const good = plain(E.save(rich(500)));
    for (const bad of [null, 5, {}, { ...good, v: 2 }, { ...good, cash: -1 }, { ...good, cash: 'x' }, { ...good, licence: 0 }, { ...good, index: 99 },
      { ...good, shops: [{ type: 'bank', c: 1, r: 1, level: 0, spent: 0, fresh: 0 }] },
      { ...good, shops: [{ type: 'sign', c: 0, r: 5, level: 0, spent: 5, fresh: 0 }] }]) {
      assert.strictEqual(E.load(bad), null, JSON.stringify(bad));
    }
  });
});

// A player for tests: builds walls first, then buys whatever helps most per euro.
function mallBot(E, style) {
  const FIXED = new Set([...E.FOUNTAIN, ...E.PLANTERS].map(String));
  const MAZE = [8, 10, 6, 12, 4, 14, 2].flatMap((c) => {
    const gap = (c / 2) % 2 ? E.ROWS - 1 : 0;
    return [...Array(E.ROWS).keys()].filter((r) => r !== gap && !FIXED.has(String([c, r])))
      .sort((a, b) => Math.abs(a - 5) - Math.abs(b - 5)).map((r) => [c, r]);
  });
  const ROWS_ONLY = [];
  for (let c = 1; c < E.COLS - 1; c++) for (const r of [4, 3, 8, 7]) if (!FIXED.has(String([c, r]))) ROWS_ONLY.push([c, r]);
  const covers = (way, c, r, range) => way.filter((p) => Math.hypot(p.c - c, p.r - r) <= range);
  const cells = style.maze ? MAZE : ROWS_ONLY;

  function threats(state) {
    const list = [];
    for (let i = state.index, seen = 0; i < E.PLAN.length && seen < 3; i++) {
      if (!E.PLAN[i].n) continue;
      seen++;
      for (const [type, count] of E.PLAN[i].groups) list.push({ f: E.FOES[type], w: count * E.FOES[type].hp * (seen === 1 ? 1.5 : 1), armor: E.FOES[type].armor ? E.armorOf(E.PLAN[i].n) : 0 });
    }
    return list;
  }
  const power = (d, level, armor) => (d.cloud ? d.dmg[level] * 2.2 : d.rate ? Math.max(d.dmg[level] * 0.2, d.dmg[level] - armor) / d.rate * (d.stun ? 1.25 : 1) : 0);
  function worth(state, list, way, type, c, r, level) {
    const d = E.SHOPS[type], range = d.range[level];
    const dy = Math.abs(r - 5), high = dy < range ? 2 * Math.sqrt(range * range - dy * dy) : 0, ground = covers(way, c, r, range).length;
    let sum = 0;
    for (const { f, w, armor } of list) {
      if ((d.hits === 'air' && !f.air) || (d.hits === 'ground' && f.air)) continue;
      sum += w * power(d, level, armor) * (f.air ? high : ground) / f.speed;
    }
    if (d.slow) { // slowing is worth as much as the other shops do on the slowed tiles
      const slowed = state.shops.filter((s) => s.type === type && !(s.c === c && s.r === r));
      const fresh = covers(way, c, r, range).filter((p) => !slowed.some((s) => Math.hypot(p.c - s.c, p.r - s.r) <= d.range[s.level]));
      const feet = list.filter((x) => !x.f.air && !x.f.steady).reduce((n, x) => n + x.w / x.f.speed, 0), gain = d.slow[level] / (1 - d.slow[level]);
      for (const p of fresh) for (const s of state.shops) if (E.SHOPS[s.type].rate && s.type !== type && E.SHOPS[s.type].hits !== 'air' && Math.hypot(p.c - s.c, p.r - s.r) <= E.SHOPS[s.type].range[s.level]) sum += feet * gain * power(E.SHOPS[s.type], s.level, 0);
    }
    return sum;
  }

  // Spends the money of one break and returns what it did.
  return function invest(state) {
    const done = [], n = E.levelOf(state.index);
    const build = (type, c, r) => { const ok = E.build(state, type, c, r); if (ok) done.push(['build', type, c, r]); return ok; };
    const grow = (s) => { const ok = E.upgrade(state, s); if (ok) done.push(['up', s.c, s.r]); return ok; };
    if (style.stopAt && n > style.stopAt && state.licence > 8) return done;
    let walls = Math.max(55, state.cash * 0.35);
    for (let i = 0; i < 300; i++) {
      const free = ([c, r]) => { const there = E.shopAt(state, c, r); return !there || (there.type === 'sign' && style.maze); };
      const wall = style.maze && MAZE.find(([c, r]) => !E.shopAt(state, c, r));
      if (wall && walls >= 5 && state.shops.length < 10 * Math.min(7, Math.ceil((n + 1) / 1.5)) && build('sign', ...wall)) { walls -= 5; continue; }
      const way = E.path(state), list = threats(state), ice = state.shops.filter((s) => s.type === 'gelato');
      if (style.ice && n >= style.iceFrom) {
        if (ice.length < style.ice) {
          const at = cells.filter(free).sort((a, b) => covers(way, ...b, 1.6).length - covers(way, ...a, 1.6).length)[0];
          if (at && !build('gelato', ...at)) break;
          continue;
        }
        const s = ice.find((x) => E.upgradeCost(x) && n >= style.iceFrom + x.level * 2);
        if (s) { if (!grow(s)) break; continue; }
      }
      const offers = [];
      for (const type of style.types) for (const [c, r] of cells) if (free([c, r])) offers.push({ v: worth(state, list, way, type, c, r, 0) / E.SHOPS[type].price, cost: E.SHOPS[type].price, go: () => build(type, c, r) });
      if (style.upgrades) for (const s of state.shops) {
        const cost = E.upgradeCost(s);
        if (cost && E.SHOPS[s.type].rate) offers.push({ v: (worth(state, list, way, s.type, s.c, s.r, s.level + 1) - worth(state, list, way, s.type, s.c, s.r, s.level)) / cost, cost, go: () => grow(s) });
      }
      const best = offers.filter((o) => o.v > 0).sort((a, b) => b.v - a.v)[0];
      if (!best || best.cost > state.cash || !best.go()) break;
    }
    return done;
  };
}

describe('MegaMall Rush: difficulty', () => {
  function play(style, difficulty) {
    const state = E.create(difficulty), invest = mallBot(E, style);
    while (state.phase === 'break') {
      E.withdraw(state, state.bank);
      invest(state);
      if (style.maze) E.deposit(state, state.cash);
      E.startRound(state);
      run(state, 600, () => { state.events.length = 0; });
      assert.notStrictEqual(state.phase, 'round', 'a round must end');
    }
    return state;
  }
  const mixed = { maze: true, types: ['espresso', 'sale', 'perfume', 'segway', 'balloon'], upgrades: true, ice: 3, iceFrom: 6 };

  for (const difficulty of ['normal', 'hard']) {
    it(`a maze with mixed, upgraded shops wins on ${difficulty} and gets a medal`, () => {
      const state = play(mixed, difficulty);
      assert.strictEqual(state.phase, 'won', `lost in round ${E.levelOf(state.index)}`);
      assert.ok(E.medal(E.profit(state)), `profit ${E.profit(state)}`);
    });
  }

  it('a maze with espresso bars only is not enough on normal', () => {
    assert.strictEqual(play({ ...mixed, types: ['espresso', 'balloon'] }, 'normal').phase, 'lost');
  });

  it('espresso bars in a row lose before round 15', () => {
    const state = play({ types: ['espresso'] }, 'normal');
    assert.strictEqual(state.phase, 'lost');
    assert.ok(E.levelOf(state.index) < 15, `lost in round ${E.levelOf(state.index)}`);
  });
});

describe('MegaMall Rush: words', () => {
  const flat = (value, at = '') => (typeof value === 'string' ? [[at, value]] : Object.entries(value).flatMap(([k, v]) => flat(v, `${at}/${k}`)));
  const de = new Map(flat(plain(T.de))), en = new Map(flat(plain(T.en)));
  const holes = (text) => (text.match(/\{\w+\}/g) || []).sort().join();

  it('has every text in German and English with the same placeholders', () => {
    assert.deepStrictEqual([...de.keys()].sort(), [...en.keys()].sort());
    for (const [k, text] of de) assert.strictEqual(holes(en.get(k)), holes(text), k);
  });

  it('names every shop and visitor and has one letter per round', () => {
    for (const words of [T.de, T.en]) {
      assert.deepStrictEqual(plain(Object.keys(words.shops)), plain(E.SHOP_KEYS));
      assert.deepStrictEqual(plain(Object.keys(words.short)), plain(E.SHOP_KEYS));
      assert.deepStrictEqual(Object.keys(words.foes).sort(), Object.keys(E.FOES).sort());
      assert.strictEqual(words.letters.length, E.ROUNDS);
    }
  });

  it('short shop texts match the rules', () => {
    for (const type of E.SHOP_KEYS) {
      const d = E.SHOPS[type], text = T.de.short[type];
      assert.strictEqual(/bremst/i.test(text), !!d.slow, type);
      assert.strictEqual(/betäubt/i.test(text), !!d.stun, type);
      assert.strictEqual(/wolke/i.test(text), !!d.cloud, type);
      assert.strictEqual(/nur Boden/.test(text), d.hits === 'ground', type);
      assert.strictEqual(/nur Luft/.test(text), d.hits === 'air', type);
      assert.strictEqual(/Boden und Luft/.test(text), d.hits === 'both', type);
    }
  });

  it('uses every text key that the page asks for', () => {
    const asked = [...html.matchAll(/data-(?:t|aria)="(\w+)"/g), ...html.matchAll(/\bt\('(\w+)'/g)].map((m) => m[1]);
    assert.ok(asked.length > 40);
    for (const k of asked) assert.ok(k in T.de, k);
  });

  it('needs no other server and no browser alerts', () => {
    assert.doesNotMatch(html, /(?:src|href)="https?:|@import|url\(\s*['"]?https?:|\bfetch\(|\balert\(|\bconfirm\(|\bprompt\(/);
  });
});
