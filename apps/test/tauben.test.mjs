import { describe, it } from 'node:test';
import assert from 'node:assert';
import fs from 'node:fs';
import path from 'node:path';

// Tauben vs. Krähen: a turn-based city game. The rules and the computer player live in
// <script id="engine"> without any DOM access, so whole matches run here.
const html = fs.readFileSync(path.join(process.cwd(), 'apps', 'TaubenVSKrähen', 'index.html'), 'utf8');
const engine = html.match(/<script id="engine">([\s\S]*?)<\/script>/);
assert.ok(engine, 'index.html must contain <script id="engine">');
const S = new Function(`${engine[1]}; return Stadt;`)();
const words = html.match(/const T = (\{[\s\S]*?\n {6}\});/);
assert.ok(words, 'index.html must contain the text object T');
const T = new Function(`return ${words[1]};`)();

const { PIGEON, CROW } = S;
const TYPES = Object.keys(S.BIRDS);
const CITIES = S.MISSIONS.map((m) => m.id);

// A match with only the given birds on the map: [type, cell]
function scene(birds, { map = 'kirche', player = PIGEON, side = player } = {}) {
  const g = S.create({ map, player, free: true });
  g.units = birds.map(([type, cell], i) => ({ id: i + 1, type, side: S.BIRDS[type].side, cell, hp: S.BIRDS[type].hp, moved: false, acted: false }));
  g.next = birds.length + 1;
  g.owner = g.owner.map((o, i) => (g.home[i] === undefined ? -1 : g.home[i]));
  g.side = side;
  return g;
}
const cell = (map, c, r) => S.city(map).at[`${c},${r}`];
const place = (map, kind) => S.city(map).cells.filter((q) => q.place === kind).map((q) => q.i);
const pass = (g) => assert.ok(S.act(g, { k: 'end' }));
// Two neighbouring plain quarters: no tower, no park, no nest
const PLAIN = [cell('kirche', 1, 3), cell('kirche', 2, 2)];

function playMatch(options, levels) {
  const g = S.create(options);
  let turns = 0;
  while (!g.over && turns++ < 120) {
    const side = g.side;
    for (const a of S.plan(g, levels[side])) {
      assert.strictEqual(g.side, side);
      assert.ok(S.act(g, a), `the computer must only plan allowed actions: ${JSON.stringify(a)}`);
      check(g);
      if (g.over) break;
    }
    assert.ok(g.over || g.side !== side, 'a turn ends with "end"');
  }
  return g;
}
function check(g) {
  const cells = S.city(g.map).cells;
  assert.strictEqual(new Set(g.units.map((u) => u.cell)).size, g.units.length, 'one bird per quarter');
  for (const u of g.units) {
    assert.ok(S.PLACES[cells[u.cell].place].land, 'no bird sits on water');
    assert.ok(u.hp > 0 && u.hp <= S.BIRDS[u.type].hp, 'hearts stay in range');
  }
  assert.ok(g.crumbs[0] >= 0 && g.crumbs[1] >= 0, 'no crumb debts');
}

describe('Tauben vs. Krähen: the city', () => {
  it('has six connected maps that are the same from both ends', () => {
    assert.strictEqual(S.MISSIONS.length, 6);
    for (const m of S.MISSIONS) {
      const city = S.city(m.id);
      const land = city.cells.filter((q) => S.PLACES[q.place].land);
      for (const q of city.cells) for (const n of q.near) assert.ok(city.cells[n].near.includes(q.i), 'neighbours are mutual');
      for (const q of land) assert.ok(city.dist[land[0].i][q.i] < 99, `${m.id}: every quarter is connected`);
      const worth = (rows) => rows.map((r) => [...r].map((l) => (l === 'A' || l === 'B' ? 'n' : l)).sort().join(''));
      assert.deepStrictEqual(worth(m.map), worth([...m.map].reverse()), `${m.id} is fair`);
    }
  });

  it('starts every match with birds of both sides on land', () => {
    for (const map of CITIES) for (const player of [PIGEON, CROW]) for (const free of [false, true]) {
      const g = S.create({ map, player, free });
      check(g);
      assert.strictEqual(g.side, player, 'the player begins');
      assert.ok(g.units.some((u) => u.side === PIGEON) && g.units.some((u) => u.side === CROW));
      assert.ok(S.valid(JSON.parse(JSON.stringify(g))), 'a match survives saving');
    }
  });

  it('gives each flock five birds with ten different skills', () => {
    assert.deepStrictEqual(S.FLOCKS.map((f) => f.length), [5, 5]);
    assert.deepStrictEqual([...S.FLOCKS[0], ...S.FLOCKS[1]].sort(), [...TYPES].sort());
    assert.strictEqual(new Set(TYPES.map((t) => S.BIRDS[t].skill)).size, 10);
  });
});

describe('Tauben vs. Krähen: flying', () => {
  it('takes the quarter a bird lands on, once per turn', () => {
    const g = scene([['stadt', PLAIN[0]], ['nebel', cell('kirche', 1, 0)]]);
    const u = g.units[0], land = Object.keys(S.reach(g, u)).map(Number);
    for (const c of land) assert.ok(S.city(g.map).dist[u.cell][c] <= S.BIRDS.stadt.fly);
    const to = land.find((c) => g.home[c] === undefined);
    assert.ok(S.act(g, { k: 'fly', u: u.id, to }));
    assert.strictEqual(g.owner[to], PIGEON);
    assert.strictEqual(S.act(g, { k: 'fly', u: u.id, to: PLAIN[0] }), false, 'no second flight');
  });

  it('never lands on water or on another bird', () => {
    const map = 'fluss', bridge = place(map, 'bridge')[0];
    const g = scene([['brief', bridge], ['stadt', S.city(map).cells[bridge].near.find((c) => S.city(map).cells[c].place !== 'water')]], { map });
    const land = S.reach(g, g.units[0]);
    for (const w of place(map, 'water')) assert.strictEqual(land[w], undefined);
    assert.strictEqual(land[g.units[1].cell], undefined);
  });

  it('stops next to an opponent, except for the homing pigeon', () => {
    const map = 'kirche', from = PLAIN[0], city = S.city(map), near = (c) => city.cells[c].near;
    for (const crow of near(from)) {
      // Two quarters away is only open when the quarter in between is not beside the crow.
      const slow = scene([['stadt', from], ['nebel', crow]]), land = S.reach(slow, slow.units[0]);
      const steps = near(from).filter((c) => c !== crow && !near(c).includes(crow));
      const open = new Set([...near(from), ...steps.flatMap(near)].filter((c) => c !== from && c !== crow));
      assert.deepStrictEqual(Object.keys(land).map(Number).sort((a, b) => a - b), [...open].sort((a, b) => a - b));
      const free = scene([['brief', from], ['nebel', crow]]);
      const reached = Object.keys(S.reach(free, free.units[0])).length;
      const all = city.cells.filter((q) => q.i !== from && q.i !== crow && city.dist[from][q.i] <= 4).length;
      assert.strictEqual(reached, all, 'the homing pigeon ignores opponents');
    }
  });
});

describe('Tauben vs. Krähen: fights', () => {
  const fight = (birds, options) => {
    const g = scene(birds, options), u = g.units[0], v = g.units[1];
    const seen = S.forecast(g, u, v, u.cell);
    assert.ok(S.act(g, { k: 'hit', u: u.id, v: v.id }));
    return { g, u, v, seen };
  };

  it('ends exactly as the forecast said, for every pair of birds', () => {
    for (const a of S.FLOCKS[0]) for (const b of S.FLOCKS[1]) for (const pair of [[a, b], [b, a]]) {
      const { u, v, seen } = fight([[pair[0], PLAIN[0]], [pair[1], PLAIN[1]]], { side: S.BIRDS[pair[0]].side });
      assert.strictEqual(v.hp, S.BIRDS[v.type].hp - seen.deal, pair.join(' > '));
      assert.strictEqual(u.hp, S.BIRDS[u.type].hp - seen.back, pair.join(' > '));
      if (seen.push >= 0) assert.strictEqual(v.cell, seen.push);
    }
  });

  it('city pigeons hit harder with friends beside the target', () => {
    const friends = S.city('kirche').cells[PLAIN[1]].near.filter((c) => c !== PLAIN[0]);
    const deal = (n) => { const g = scene([['stadt', PLAIN[0]], ['nebel', PLAIN[1]], ...friends.slice(0, n).map((c) => ['brief', c])]); return S.forecast(g, g.units[0], g.units[1], PLAIN[0]).deal; };
    assert.deepStrictEqual([deal(0), deal(1), deal(2), deal(3)], [2, 3, 4, 4]);
  });

  it('wood pigeon and tower protect, the raven weakens', () => {
    const near = S.city('kirche').cells[PLAIN[0]].near.filter((c) => c !== PLAIN[1]);
    const nebel = (extra) => { const g = scene([['nebel', PLAIN[1]], ['stadt', PLAIN[0]], ...extra], { side: CROW }); return S.forecast(g, g.units[0], g.units[1], PLAIN[1]).deal; };
    assert.strictEqual(nebel([]), 3);
    assert.strictEqual(nebel([['ringel', near[0]]]), 2);
    const tower = place('kirche', 'tower')[0], beside = S.city('kirche').cells[tower].near[0];
    const g = scene([['nebel', beside], ['stadt', tower]], { side: CROW });
    assert.strictEqual(S.forecast(g, g.units[0], g.units[1], beside).deal, 2);
    const h = scene([['kropf', PLAIN[0]], ['nebel', PLAIN[1]], ['rabe', near[0]]]);
    assert.strictEqual(S.forecast(h, h.units[0], h.units[1], PLAIN[0]).deal, 2);
  });

  it('pouter pushes, magpie takes nothing back, jay reaches two quarters', () => {
    const push = fight([['kropf', PLAIN[0]], ['rabe', PLAIN[1]]]);
    assert.ok(push.seen.push >= 0 && push.v.cell === push.seen.push && push.u.hp === S.BIRDS.kropf.hp);
    assert.strictEqual(fight([['elster', PLAIN[0]], ['ringel', PLAIN[1]]], { side: CROW }).seen.back, 0);
    const far = S.city('kirche').dist[PLAIN[0]].indexOf(2);
    assert.strictEqual(fight([['haeher', PLAIN[0]], ['ringel', far]], { side: CROW }).seen.back, 0);
    const g = scene([['nebel', PLAIN[0]], ['ringel', far]], { side: CROW });
    assert.strictEqual(S.act(g, { k: 'hit', u: 1, v: 2 }), false, 'others need to sit next to the target');
  });

  it('jackdaw steals a crumb, hooded crow heals after a win, turtle dove heals its neighbours', () => {
    const g = scene([['dohle', PLAIN[0]], ['ringel', PLAIN[1]]], { side: CROW });
    g.crumbs = [5, 0];
    S.act(g, { k: 'hit', u: 1, v: 2 });
    assert.deepStrictEqual(g.crumbs, [4, 1]);

    const h = scene([['nebel', PLAIN[0]], ['brief', PLAIN[1]]], { side: CROW });
    h.units[0].hp = 2; h.units[1].hp = 1;
    S.act(h, { k: 'hit', u: 1, v: 2 });
    assert.strictEqual(h.units.length, 1);
    assert.deepStrictEqual([h.units[0].hp, h.units[0].cell, h.owner[PLAIN[1]]], [4, PLAIN[1], CROW], 'the winner moves in');

    const d = scene([['turtel', PLAIN[0]], ['stadt', PLAIN[1]], ['nebel', cell('kirche', 4, 1)]], { side: CROW });
    d.units[1].hp = 3;
    pass(d);
    assert.strictEqual(d.units[1].hp, 5);
  });
});

describe('Tauben vs. Krähen: nests, crumbs and flock powers', () => {
  it('hatches birds from crumbs on a free nest', () => {
    const g = scene([['stadt', PLAIN[0]], ['nebel', cell('kirche', 4, 1)]]);
    const nest = S.nests(g, PIGEON)[0];
    g.crumbs[PIGEON] = 3;
    assert.strictEqual(S.act(g, { k: 'hatch', cell: nest, type: 'ringel' }), false, 'too few crumbs');
    assert.strictEqual(S.act(g, { k: 'hatch', cell: nest, type: 'dohle' }), false, 'no crows from a pigeon nest');
    assert.ok(S.act(g, { k: 'hatch', cell: nest, type: 'stadt' }));
    assert.strictEqual(g.crumbs[PIGEON], 0);
    assert.ok(S.on(g, nest).moved, 'a new bird rests first');
    assert.strictEqual(S.nests(g, PIGEON).length, 0, 'the nest is taken now');
  });

  it('pays for bakeries and markets', () => {
    const g = scene([['stadt', PLAIN[0]], ['nebel', cell('markt', 4, 1)]], { map: 'markt' });
    const before = S.income(g, PIGEON);
    g.owner[place('markt', 'bakery')[0]] = PIGEON;
    g.owner[place('markt', 'market')[0]] = PIGEON;
    assert.strictEqual(S.income(g, PIGEON), before + 3);
  });

  it('a nest changes hands after one full round, and the last nest decides the match', () => {
    const g = scene([['stadt', cell('kirche', 1, 1)], ['nebel', cell('kirche', 0, 5)]]);
    const nest = +Object.keys(g.home).find((c) => g.home[c] === CROW);
    assert.ok(S.act(g, { k: 'fly', u: 1, to: nest }));
    assert.strictEqual(g.home[nest], CROW, 'landing alone is not enough');
    pass(g); assert.strictEqual(g.over, null);
    pass(g);
    assert.deepStrictEqual(g.over, { winner: PIGEON, why: 'nest' });
  });

  it('big splat hits a crow and its neighbours, "once more" wakes a crow', () => {
    const g = scene([['stadt', PLAIN[0]], ['rabe', PLAIN[1]], ['nebel', S.city('kirche').cells[PLAIN[1]].near.find((c) => c !== PLAIN[0])]]);
    assert.strictEqual(S.act(g, { k: 'power', cell: PLAIN[1] }), false, 'not ready in round 1');
    g.wait = [0, 0];
    assert.ok(S.act(g, { k: 'power', cell: PLAIN[1] }));
    assert.deepStrictEqual(g.units.map((u) => u.hp), [8, 6, 5]);
    assert.strictEqual(g.wait[PIGEON], S.RULES.powerEvery);

    const h = scene([['nebel', PLAIN[0]], ['stadt', cell('kirche', 4, 1)]], { side: CROW });
    h.wait = [0, 0]; h.units[0].moved = h.units[0].acted = true;
    assert.ok(S.act(h, { k: 'power', cell: PLAIN[0] }));
    assert.deepStrictEqual([h.units[0].moved, h.units[0].acted], [false, false]);
  });
});

describe('Tauben vs. Krähen: how a match ends', () => {
  it('three quarters of the city win at once', () => {
    const g = scene([['stadt', PLAIN[0]], ['nebel', cell('kirche', 4, 1)]]), city = S.city('kirche');
    let left = city.need - S.count(g, PIGEON) - 1;
    const to = Object.keys(S.reach(g, g.units[0])).map(Number).find((c) => g.home[c] === undefined);
    for (const q of city.cells) if (left && g.owner[q.i] < 0 && q.i !== to) { g.owner[q.i] = PIGEON; left--; }
    assert.ok(S.act(g, { k: 'fly', u: 1, to }));
    assert.deepStrictEqual(g.over, { winner: PIGEON, why: 'city' });
  });

  it('without nests the last bird on the map wins', () => {
    const g = S.create({ map: 'park', player: PIGEON });
    const crow = g.units.find((u) => u.side === CROW), me = g.units.find((u) => u.side === PIGEON);
    g.units = [me, crow]; crow.hp = 1; me.cell = S.city('park').cells[crow.cell].near[0];
    assert.ok(S.act(g, { k: 'hit', u: me.id, v: crow.id }));
    assert.deepStrictEqual(g.over, { winner: PIGEON, why: 'birds' });
  });

  it('at sunrise the larger part of the city wins, a tie ends in a draw', () => {
    const start = () => { const g = scene([['stadt', PLAIN[0]], ['nebel', cell('kirche', 4, 1)]]); g.round = g.rounds; return g; };
    const g = start();
    g.owner[PLAIN[0]] = PIGEON;
    pass(g); pass(g);
    assert.deepStrictEqual(g.over, { winner: PIGEON, why: 'time' });
    const h = start();
    for (let i = 0; i < 2 * (S.RULES.overtime + 1); i++) pass(h);
    assert.deepStrictEqual(h.over, { winner: -1, why: 'time' });
  });

  it('gives stars for winning, for speed and for keeping the birds', () => {
    const g = S.create({ map: 'gasse', player: CROW });
    const m = S.mission('gasse');
    const stars = (winner, round, lost) => { g.over = { winner, why: 'city' }; g.round = round; g.lost = [0, lost]; return S.stars(g); };
    assert.deepStrictEqual([stars(PIGEON, 1, 0), stars(CROW, m.par + 1, m.lost + 1), stars(CROW, m.par, m.lost + 1), stars(CROW, m.par, m.lost)], [0, 1, 2, 3]);
  });

  it('rejects broken or finished saves', () => {
    const g = S.create({ map: 'stadt', player: PIGEON });
    assert.ok(S.valid(g));
    for (const bad of [null, {}, { ...g, v: 0 }, { ...g, map: 'nowhere' }, { ...g, owner: [1] }, { ...g, level: 9 }, { ...g, over: { winner: 0 } }, { ...g, units: [{ type: 'dodo' }] }]) assert.ok(!S.valid(bad));
  });
});

describe('Tauben vs. Krähen: the computer', () => {
  it('plays every campaign map to an end within the rules, on both sides', () => {
    for (const map of CITIES) for (const player of [PIGEON, CROW]) {
      const g = playMatch({ map, player, seed: 7 }, [1, 1]);
      assert.ok(g.over, `${map} must end`);
    }
  });

  it('gets stronger with the level', () => {
    let wins = 0, games = 0;
    for (const map of ['gasse', 'kirche', 'markt']) for (const player of [PIGEON, CROW]) for (const seed of [1, 2]) {
      const levels = [0, 0]; levels[player] = 0; levels[1 - player] = 2;
      const g = playMatch({ map, player, free: true, seed }, levels);
      games++; if (g.over.winner === 1 - player) wins++;
    }
    assert.ok(wins >= games * 0.8, `clever beats easy-going in ${wins} of ${games} matches`);
  });

  it('can be beaten by careful play in every mission', () => {
    for (const map of CITIES) for (const player of [PIGEON, CROW]) {
      const won = [1, 2, 3, 4].some((seed) => {
        const levels = []; levels[player] = 3; levels[1 - player] = S.mission(map).level[player];
        return playMatch({ map, player, seed }, levels).over.winner === player;
      });
      assert.ok(won, `${map} must be winnable for side ${player}`);
    }
  });
});

describe('Tauben vs. Krähen: page', () => {
  it('has all texts in German and English', () => {
    const shape = (o) => (typeof o === 'function' ? 'fn' : Array.isArray(o) ? o.map(shape) : o && typeof o === 'object' ? Object.fromEntries(Object.keys(o).sort().map((k) => [k, shape(o[k])])) : typeof o);
    assert.deepStrictEqual(shape(T.de), shape(T.en));
    for (const lang of ['de', 'en']) {
      for (const type of TYPES) assert.ok(T[lang].birds[type].every((s) => s.length > 2), `${lang}: ${type}`);
      for (const id of CITIES) assert.ok(T[lang].names[id] && T[lang].talk[id].length === 2, `${lang}: ${id}`);
      for (const p of Object.keys(S.PLACES)) assert.ok(T[lang].places[p], `${lang}: ${p}`);
    }
    for (const type of TYPES) assert.notStrictEqual(T.de.birds[type][1], T.en.birds[type][1]);
  });

  it('names the numbers the rules really use', () => {
    assert.match(T.de.power[0][1], new RegExp(`${S.RULES.splat} Schaden, ${S.RULES.splatNear} `));
    assert.match(T.en.power[0][1], new RegExp(`${S.RULES.splat} damage, ${S.RULES.splatNear} `));
    assert.match(T.de.places.park[1], new RegExp(`${S.RULES.parkHeal} Herzen`));
    assert.match(T.de.places.bakery[1], new RegExp(`^${S.PLACES.bakery.food} `));
    assert.match(T.de.places.market[1], new RegExp(`^${S.PLACES.market.food} `));
    assert.match(T.de.places.tower[1], new RegExp(`${S.RULES.cover} weniger`));
    assert.strictEqual(S.RULES.share, 0.75);
  });

  it('has a picture for every bird', () => {
    const code = html.slice(html.indexOf('var Art = '), html.indexOf('(function () {', html.indexOf('LOOK: LOOK };')));
    const Art = new Function('Stadt', `${code}; return Art;`)(S);
    for (const type of TYPES) assert.ok(Art.LOOK[type], type);
  });

  it('draws and plays without foreign files', () => {
    const links = (html.match(/(?:src|href)="[^"]*"/g) || []).filter((l) => /https?:|\/\//.test(l));
    assert.deepStrictEqual(links, []);
    assert.ok(!/\bfetch\(|XMLHttpRequest|WebSocket/.test(html.replace(/<script data-handy-app>[\s\S]*?<\/script>/, '')));
  });
});

// Same rule as in handy.test.mjs: without a browser this is skipped on a laptop, but fails in CI.
const chrome = [process.env.CHROME_PATH, '/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium', '/usr/bin/chromium-browser',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', 'C:/Program Files/Google/Chrome/Application/chrome.exe'].find((p) => p && fs.existsSync(p));

describe('Tauben vs. Krähen: played by touch', { skip: !chrome && !process.env.CI ? 'no Chrome found (set CHROME_PATH)' : false, timeout: 60000 }, () => {
  async function open(game, run) {
    const { chromium } = await import('playwright-core');
    const browser = await chromium.launch({ executablePath: chrome });
    try {
      const context = await browser.newContext({ viewport: { width: 360, height: 640 }, isMobile: true, hasTouch: true, reducedMotion: 'reduce', locale: 'de-DE' });
      const page = await context.newPage(), errors = [];
      page.on('pageerror', (e) => errors.push(e.message));
      await page.route('**/*', (route) => (new URL(route.request().url()).pathname === '/' ? route.fulfill({ contentType: 'text/html; charset=utf-8', body: html }) : route.fulfill({ status: 204 })));
      await page.addInitScript((save) => { if (!localStorage.getItem('taubenkraehen_save')) localStorage.setItem('taubenkraehen_save', save); },
        JSON.stringify({ v: 1, side: PIGEON, stars: [{}, {}], seen: { pick: 1, fly: 1, hit: 1, hatch: 1, power: 1, hold: 1, end: 1 }, free: { map: 'markt', level: 0 }, game }));
      await page.goto('http://localhost/');
      await page.tap('#resume');
      await run(page, async () => JSON.parse(await page.evaluate(() => localStorage.getItem('taubenkraehen_save'))).game);
      assert.deepStrictEqual(errors, []);
    } finally { await browser.close(); }
  }
  const tap = (page, c) => page.locator(`.cell[data-i="${c}"]`).tap({ force: true });

  it('hatches at one nest while the other one is under siege', async () => {
    const homes = place('markt', 'nest').sort((a, b) => a - b), own = homes[homes.length - 1], second = homes[1];
    const g = scene([['stadt', cell('markt', 2, 3)], ['nebel', own]], { map: 'markt' });
    g.home[second] = g.owner[second] = PIGEON; g.crumbs = [9, 0];
    assert.strictEqual(g.home[own], PIGEON);
    await open(g, async (page, saved) => {
      await tap(page, second);
      await page.tap('[data-hatch="stadt"]');
      await page.tap('#endTurn'); // the big button says "hatch" now
      await page.waitForTimeout(300);
      assert.ok(S.on(await saved(), second), 'a bird sits on the second nest');
    });
  });

  it('flies, takes it back and keeps the match after a reload', async () => {
    const from = cell('kirche', 1, 3), to = cell('kirche', 2, 2);
    const g = scene([['stadt', from], ['nebel', cell('kirche', 4, 1)]]);
    await open(g, async (page, saved) => {
      await tap(page, from); await tap(page, to); await page.waitForTimeout(300);
      assert.strictEqual((await saved()).units[0].cell, to);
      await page.tap('#undo'); await page.waitForTimeout(100);
      assert.strictEqual((await saved()).units[0].cell, from);
      await tap(page, from); await tap(page, to); await page.waitForTimeout(300);
      await page.reload();
      await page.tap('#resume');
      assert.strictEqual((await saved()).units[0].cell, to);
    });
  });
});
